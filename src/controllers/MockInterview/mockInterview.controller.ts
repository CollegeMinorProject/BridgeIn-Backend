import { Types } from "mongoose";
import { z } from "zod";
import { JobPost } from "../../models/jobPost.model";
import {
  MOCK_INTERVIEW_DURATION_MS,
  MockInterview,
} from "../../models/mockInterview.model";
import {
  chooseAdaptiveInterviewStep,
  generateMockInterviewQuestions,
} from "../../services/mockInterviewAi.service";
import { processMockInterviewAutoSubmit } from "../../services/mockInterviewSubmission.service";
import {
  enqueueMockInterviewEvaluation,
  scheduleMockInterviewAutoSubmit,
} from "../../queues/mockInterview.queue";
import { ApiError } from "../../utils/ErrorHandling.ts/APIError";
import { asyncHandler } from "../../utils/ErrorHandling.ts/asyncHandler";
import { ApiResponse } from "../../utils/ErrorHandling.ts/APIResponse";

const startInterviewSchema = z.object({
  jobId: z.string().trim().min(1),
});

const saveAnswerSchema = z.object({
  answer: z.string().max(10_000, "Answers cannot exceed 10,000 characters."),
});

export const getMockInterviewHistory = asyncHandler(async (req, res) => {
  if (!req.user) throw new ApiError(401, "Sign in to view your interview history.");

  const interviews = await MockInterview.find({ candidate_id: req.user })
    .sort({ startedAt: -1 })
    .select("target_role status startedAt submittedAt overall_score questions.candidate_answer")
    .lean();

  res.json(
    new ApiResponse(
      200,
      interviews.map((interview) => ({
        interview_id: String(interview._id),
        target_role: interview.target_role,
        status: interview.status,
        startedAt: interview.startedAt.toISOString(),
        submittedAt: interview.submittedAt?.toISOString() ?? null,
        overall_score: interview.overall_score,
        question_count: interview.questions.length,
        answered_count: interview.questions.filter((question) =>
          question.candidate_answer.trim().length > 0,
        ).length,
      })),
      "Interview history retrieved.",
    ),
  );
});

export const startMockInterview = asyncHandler(async (req, res) => {
  if (!req.user) throw new ApiError(401, "Sign in to start an interview.");

  const input = startInterviewSchema.safeParse(req.body);
  if (!input.success || !Types.ObjectId.isValid(input.data.jobId)) {
    throw new ApiError(400, "A valid jobId is required.");
  }

  const job = await JobPost.findById(input.data.jobId)
    .select("title description requirements skills_required")
    .lean();
  if (!job) throw new ApiError(404, "Job not found.");

  // Make a repeated start request (for example, a retry after a slow
  // response) resume the existing active session instead of paying to
  // generate and store another set of questions.
  const activeInterview = await MockInterview.findOne({
    candidate_id: req.user,
    job_post_id: job._id,
    status: "in_progress",
    deadline: { $gt: new Date() },
  })
    .sort({ startedAt: -1 })
    .select("startedAt deadline questions");
  if (activeInterview) {
    res.status(200).json(
      new ApiResponse(
        200,
        {
          interview_id: String(activeInterview._id),
          job_id: String(job._id),
          startedAt: activeInterview.startedAt.toISOString(),
          deadline: activeInterview.deadline.toISOString(),
          questions: activeInterview.questions.map((question) => ({
            id: String(question._id),
            questionId: question.questionId,
            question_number: question.question_number,
            question: question.questionText,
            questionText: question.questionText,
            topic: question.topic,
            difficulty: question.difficulty,
            questionType: question.questionType,
          })),
        },
        "Existing AI demo interview resumed.",
      ),
    );
    return;
  }

  // Keep novelty scoped to this candidate and job; do not read another
  // candidate's interview content into the generation prompt.
  const recentInterviews = await MockInterview.find({
    candidate_id: req.user,
    job_post_id: job._id,
  })
    .sort({ startedAt: -1 })
    .limit(2)
    .select("questions.questionText questions.question")
    .lean();
  const previousQuestionTexts = recentInterviews.flatMap((previous) =>
    previous.questions.map((question) => question.questionText || question.question),
  );
  const generatedQuestions = await generateMockInterviewQuestions(
    { ...job, responsibilities: job.description },
    previousQuestionTexts,
  );
  // Start the 30-minute clock only after question generation has completed.
  const startedAt = new Date();
  const deadline = new Date(startedAt.getTime() + MOCK_INTERVIEW_DURATION_MS);
  const interview = await MockInterview.create({
    candidate_id: req.user,
    job_post_id: job._id,
    target_role: job.title,
    questions: generatedQuestions.map((question) => ({
      ...question,
      _id: question.questionId,
      question: question.questionText,
      model_answer: question.modelAnswer,
    })),
    startedAt,
    deadline,
  });

  try {
    await scheduleMockInterviewAutoSubmit(String(interview._id), deadline);
  } catch {
    await MockInterview.deleteOne({ _id: interview._id, status: "in_progress" });
    throw new ApiError(
      503,
      "Interview scheduling is temporarily unavailable. Please try again.",
    );
  }

  res.status(201).json(
    new ApiResponse(
      201,
      {
        interview_id: String(interview._id),
        job_id: String(job._id),
        startedAt: interview.startedAt.toISOString(),
        deadline: interview.deadline.toISOString(),
        questions: interview.questions.map((question) => ({
          id: String(question._id),
          questionId: question.questionId,
          question_number: question.question_number,
          question: question.questionText,
          questionText: question.questionText,
          topic: question.topic,
          difficulty: question.difficulty,
          questionType: question.questionType,
        })),
      },
      "AI demo interview started.",
    ),
  );
});

export const submitMockInterview = asyncHandler(async (req, res) => {
  if (!req.user) throw new ApiError(401, "Sign in to submit this interview.");
  const { interviewId } = req.params;
  if (typeof interviewId !== "string" || !Types.ObjectId.isValid(interviewId)) {
    throw new ApiError(400, "Invalid interview ID.");
  }

  const filter = { _id: interviewId, candidate_id: req.user };
  const current = await MockInterview.findOne(filter)
    .select("status deadline submittedAt")
    .lean();
  if (!current) throw new ApiError(404, "Interview not found.");

  if (current.status === "completed") {
    res.json(
      new ApiResponse(
        200,
        {
          interview_id: interviewId,
          status: current.status,
          submittedAt: current.submittedAt?.toISOString() ?? null,
        },
        "Interview was already submitted.",
      ),
    );
    return;
  }
  if (current.status === "evaluation_failed") {
    throw new ApiError(503, "The interview was submitted, but evaluation failed.");
  }

  let submission = current;
  if (current.status === "in_progress") {
    const now = new Date();
    const submittedAt = current.deadline.getTime() <= now.getTime()
      ? current.deadline
      : now;
    const transitioned = await MockInterview.findOneAndUpdate(
      { ...filter, status: "in_progress" },
      {
        $set: {
          status: "evaluating",
          submittedAt,
          endedAt: submittedAt,
        },
      },
      { new: true },
    )
      .select("status deadline submittedAt")
      .lean();

    if (transitioned) {
      submission = transitioned;
    } else {
      const latest = await MockInterview.findOne(filter)
        .select("status deadline submittedAt")
        .lean();
      if (!latest) throw new ApiError(404, "Interview not found.");
      if (latest.status !== "evaluating") {
        throw new ApiError(409, "This interview can no longer be submitted.");
      }
      submission = latest;
    }
  }

  // The deterministic queue job ID makes retries and concurrent submit
  // requests converge on one evaluation job.
  try {
    await enqueueMockInterviewEvaluation(interviewId);
  } catch {
    throw new ApiError(
      503,
      "Submission was saved, but evaluation could not be queued. Retry submission to resume it.",
    );
  }

  res.status(202).json(
    new ApiResponse(
      202,
      {
        interview_id: interviewId,
        status: submission.status,
        submittedAt: submission.submittedAt?.toISOString() ?? null,
      },
      "Interview submitted. Evaluation is processing.",
    ),
  );
});

export const getMockInterviewSession = asyncHandler(async (req, res) => {
  if (!req.user) throw new ApiError(401, "Sign in to view this interview.");
  const { interviewId } = req.params;
  if (typeof interviewId !== "string" || !Types.ObjectId.isValid(interviewId)) {
    throw new ApiError(400, "Invalid interview ID.");
  }

  let interview = await MockInterview.findOne({
    _id: interviewId,
    candidate_id: req.user,
  }).select("status startedAt deadline submittedAt questions");
  if (!interview) throw new ApiError(404, "Interview not found.");

  // Recover if a delayed timer has not run yet, or if a prior submit changed
  // the status but was interrupted before evaluation could be enqueued.
  if (
    interview.status === "evaluating" ||
    (interview.status === "in_progress" && interview.deadline.getTime() <= Date.now())
  ) {
    try {
      await processMockInterviewAutoSubmit(interviewId);
    } catch {
      throw new ApiError(
        503,
        "Interview finalization is queued for retry. Please refresh shortly.",
      );
    }
    const latest = await MockInterview.findOne({
      _id: interviewId,
      candidate_id: req.user,
    }).select("status startedAt deadline submittedAt questions");
    if (!latest) throw new ApiError(404, "Interview not found.");
    interview = latest;
  }

  res.json(
    new ApiResponse(
      200,
      {
        interview_id: String(interview._id),
        status: interview.status,
        startedAt: interview.startedAt.toISOString(),
        deadline: interview.deadline.toISOString(),
        submittedAt: interview.submittedAt?.toISOString() ?? null,
        questions: interview.questions.map((question) => ({
          id: String(question._id),
          questionId: question.questionId,
          question_number: question.question_number,
          question: question.questionText,
          questionText: question.questionText,
          topic: question.topic,
          difficulty: question.difficulty,
          questionType: question.questionType,
          is_adaptive_follow_up: question.is_adaptive_follow_up,
          answer: question.candidate_answer,
          answered: question.candidate_answer.trim().length > 0,
        })),
      },
      "Interview retrieved.",
    ),
  );
});

export const advanceMockInterview = asyncHandler(async (req, res) => {
  if (!req.user) throw new ApiError(401, "Sign in to continue this interview.");

  const { interviewId, questionId } = req.params;
  if (
    typeof interviewId !== "string" ||
    !Types.ObjectId.isValid(interviewId) ||
    typeof questionId !== "string" ||
    !Types.ObjectId.isValid(questionId)
  ) {
    throw new ApiError(400, "Invalid interview ID or question ID.");
  }

  const now = new Date();
  const interview = await MockInterview.findOne({
    _id: interviewId,
    candidate_id: req.user,
  }).lean();
  if (!interview) throw new ApiError(404, "Interview not found.");
  if (interview.status !== "in_progress") {
    throw new ApiError(409, "This interview has already been submitted.");
  }
  if (interview.deadline.getTime() <= now.getTime()) {
    throw new ApiError(409, "The interview deadline has passed.");
  }

  const currentIndex = interview.questions.findIndex(
    (question) => String(question._id) === questionId,
  );
  if (currentIndex < 0) throw new ApiError(404, "Question not found in this interview.");
  const currentQuestion = interview.questions[currentIndex];
  const plannedNextQuestion = interview.questions[currentIndex + 1];
  const unchangedNextQuestion = plannedNextQuestion
    ? {
        id: String(plannedNextQuestion._id),
        question_number: plannedNextQuestion.question_number,
        question: plannedNextQuestion.questionText,
        answer: plannedNextQuestion.candidate_answer,
        answered: plannedNextQuestion.candidate_answer.trim().length > 0,
        is_adaptive_follow_up: plannedNextQuestion.is_adaptive_follow_up,
      }
    : null;

  if (
    !plannedNextQuestion ||
    !currentQuestion.candidate_answer.trim() ||
    plannedNextQuestion.candidate_answer.trim() ||
    plannedNextQuestion.is_adaptive_follow_up ||
    (interview.adaptive_follow_up_count ?? 0) >= 3
  ) {
    res.json(new ApiResponse(200, { action: "continue", next_question: unchangedNextQuestion }, "Continue to the planned question."));
    return;
  }

  // Claim this answer's decision once so retries do not generate duplicate probes.
  const claimedInterview = await MockInterview.findOneAndUpdate(
    {
      _id: interviewId,
      candidate_id: req.user,
      status: "in_progress",
      deadline: { $gt: now },
      questions: {
        $elemMatch: {
          _id: currentQuestion._id,
          follow_up_decision_made: { $ne: true },
          candidate_answer: currentQuestion.candidate_answer,
        },
      },
    },
    { $set: { "questions.$.follow_up_decision_made": true } },
    { new: true },
  ).lean();

  if (!claimedInterview) {
    res.json(new ApiResponse(200, { action: "continue", next_question: unchangedNextQuestion }, "Continue to the planned question."));
    return;
  }

  const recentAnsweredQuestions = claimedInterview.questions
    .slice(Math.max(0, currentIndex - 3), currentIndex + 1)
    .map((question) => ({
      question: question.questionText,
      answer: question.candidate_answer.slice(0, 1500),
    }));
  const decision = await chooseAdaptiveInterviewStep({
    role: claimedInterview.target_role,
    currentQuestion: currentQuestion.questionText,
    currentTopic: currentQuestion.topic,
    candidateAnswer: currentQuestion.candidate_answer,
    plannedNextQuestion: plannedNextQuestion.questionText,
    recentAnsweredQuestions,
  });

  if (decision.action === "continue") {
    res.json(new ApiResponse(200, { action: "continue", next_question: unchangedNextQuestion }, "Continue to the planned question."));
    return;
  }

  const question = decision.followUp;
  const updatedInterview = await MockInterview.findOneAndUpdate(
    {
      _id: interviewId,
      candidate_id: req.user,
      status: "in_progress",
      deadline: { $gt: new Date() },
      $or: [
        { adaptive_follow_up_count: { $lt: 3 } },
        { adaptive_follow_up_count: { $exists: false } },
      ],
      "questions._id": plannedNextQuestion._id,
    },
    {
      $set: {
        "questions.$[next].questionText": question.questionText,
        "questions.$[next].question": question.questionText,
        "questions.$[next].topic": question.topic,
        "questions.$[next].difficulty": question.difficulty,
        "questions.$[next].questionType": question.questionType,
        "questions.$[next].modelAnswer": question.modelAnswer,
        "questions.$[next].model_answer": question.modelAnswer,
        "questions.$[next].is_adaptive_follow_up": true,
      },
      $inc: { adaptive_follow_up_count: 1 },
    },
    {
      new: true,
      runValidators: true,
      arrayFilters: [
        {
          "next._id": plannedNextQuestion._id,
          "next.candidate_answer": "",
          "next.is_adaptive_follow_up": { $ne: true },
        },
      ],
    },
  ).lean();

  const adaptedQuestion = updatedInterview?.questions.find(
    (item) => String(item._id) === String(plannedNextQuestion._id),
  );
  if (!adaptedQuestion) {
    res.json(new ApiResponse(200, { action: "continue", next_question: unchangedNextQuestion }, "Continue to the planned question."));
    return;
  }

  res.json(
    new ApiResponse(
      200,
      {
        action: "ask_follow_up",
        next_question: {
          id: String(adaptedQuestion._id),
          question_number: adaptedQuestion.question_number,
          question: adaptedQuestion.questionText,
          answer: adaptedQuestion.candidate_answer,
          answered: adaptedQuestion.candidate_answer.trim().length > 0,
          is_adaptive_follow_up: true,
        },
      },
      "The AI interviewer chose a follow-up question.",
    ),
  );
});

export const getMockInterviewReport = asyncHandler(async (req, res) => {
  if (!req.user) throw new ApiError(401, "Sign in to view this interview report.");
  const { interviewId } = req.params;
  if (typeof interviewId !== "string" || !Types.ObjectId.isValid(interviewId)) {
    throw new ApiError(400, "Invalid interview ID.");
  }

  const interview = await MockInterview.findOne({
    _id: interviewId,
    candidate_id: req.user,
  })
    .select("status submittedAt overall_score final_report questions.question_number questions.question questions.candidate_answer")
    .lean();
  if (!interview) throw new ApiError(404, "Interview not found.");
  if (interview.status === "in_progress") {
    throw new ApiError(409, "Submit the interview before viewing its report.");
  }
  if (interview.status === "evaluating") {
    res.status(202).json(
      new ApiResponse(
        202,
        { interview_id: interviewId, status: interview.status },
        "Interview evaluation is still processing.",
      ),
    );
    return;
  }
  if (interview.status === "evaluation_failed" || !interview.final_report) {
    throw new ApiError(503, "The interview report is not available because evaluation failed.");
  }

  const question_feedback = interview.final_report.question_feedback.map((item) => {
    const question = interview.questions.find(
      (entry) => entry.question_number === item.question_number,
    );
    return {
      ...item,
      question: question?.question ?? "",
      user_answer: question?.candidate_answer ?? "",
    };
  });

  res.json(
    new ApiResponse(
      200,
      {
        interview_id: interviewId,
        status: interview.status,
        submittedAt: interview.submittedAt?.toISOString() ?? null,
        overall_score: interview.overall_score,
        report: {
          ...interview.final_report,
          question_feedback,
        },
      },
      "Interview report retrieved.",
    ),
  );
});

export const saveMockInterviewAnswer = asyncHandler(async (req, res) => {
  if (!req.user) throw new ApiError(401, "Sign in to save an interview answer.");

  const { interviewId, questionId } = req.params;
  if (
    typeof interviewId !== "string" ||
    !Types.ObjectId.isValid(interviewId) ||
    typeof questionId !== "string" ||
    !Types.ObjectId.isValid(questionId)
  ) {
    throw new ApiError(400, "Invalid interview ID or question ID.");
  }

  const input = saveAnswerSchema.safeParse(req.body);
  if (!input.success) {
    throw new ApiError(400, input.error.issues[0]?.message ?? "Invalid answer.");
  }

  const now = new Date();
  const ownedInterview = await MockInterview.findOne({
    _id: interviewId,
    candidate_id: req.user,
  })
    .select("status deadline questions._id")
    .lean();

  // Use the same response for a missing interview and one owned by someone
  // else so this endpoint does not reveal another user's interview IDs.
  if (!ownedInterview) throw new ApiError(404, "Interview not found.");
  if (
    !(ownedInterview.questions ?? []).some(
      (question) => String(question._id) === questionId,
    )
  ) {
    throw new ApiError(404, "Question not found in this interview.");
  }
  if (ownedInterview.status !== "in_progress") {
    throw new ApiError(409, "This interview has been submitted; answers can no longer be changed.");
  }
  if (ownedInterview.deadline.getTime() <= now.getTime()) {
    throw new ApiError(409, "The interview deadline has passed; answers can no longer be changed.");
  }

  // Repeat the ownership, status, and deadline conditions in the write filter
  // so a concurrent submission or deadline crossing cannot save a late answer.
  const updatedInterview = await MockInterview.findOneAndUpdate(
    {
      _id: interviewId,
      candidate_id: req.user,
      status: "in_progress",
      deadline: { $gt: new Date() },
      "questions._id": questionId,
    },
    {
      $set: {
        "questions.$.candidate_answer": input.data.answer,
        "questions.$.answered": input.data.answer.trim().length > 0,
      },
    },
    { new: true, runValidators: true },
  );

  if (!updatedInterview) {
    const current = await MockInterview.findOne({
      _id: interviewId,
      candidate_id: req.user,
    })
      .select("status deadline questions._id")
      .lean();
    if (!current) throw new ApiError(404, "Interview not found.");
    if (
      !(current.questions ?? []).some(
        (question) => String(question._id) === questionId,
      )
    ) {
      throw new ApiError(404, "Question not found in this interview.");
    }
    if (current.status !== "in_progress") {
      throw new ApiError(409, "This interview has been submitted; answers can no longer be changed.");
    }
    if (current.deadline.getTime() <= Date.now()) {
      throw new ApiError(409, "The interview deadline has passed; answers can no longer be changed.");
    }
    throw new ApiError(409, "The answer could not be saved. Please try again.");
  }

  const question = updatedInterview.questions.find(
    (item) => String(item._id) === questionId,
  );
  if (!question) throw new ApiError(404, "Question not found in this interview.");

  res.json(
    new ApiResponse(
      200,
      {
        interview_id: String(updatedInterview._id),
        question_id: String(question._id),
        question_number: question.question_number,
        answer: question.candidate_answer,
        answered: question.answered,
        savedAt: updatedInterview.updatedAt.toISOString(),
      },
      "Answer saved.",
    ),
  );
});
