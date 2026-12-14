import mongoose from "mongoose";

export const MOCK_INTERVIEW_QUESTION_COUNT = 15;
export const MOCK_INTERVIEW_DURATION_MS = 30 * 60 * 1000;
export const MOCK_INTERVIEW_DIFFICULTIES = ["easy", "medium", "hard"] as const;
export const MOCK_INTERVIEW_QUESTION_TYPES = [
  "technical",
  "behavioral",
  "situational",
  "problem_solving",
  "communication",
  "language",
  "role_specific",
] as const;

export const MOCK_INTERVIEW_STATUSES = [
  "in_progress",
  "evaluating",
  "evaluation_failed",
  "completed",
] as const;
export type MockInterviewStatus = (typeof MOCK_INTERVIEW_STATUSES)[number];
export const MOCK_QUESTION_ANSWER_STATUSES = ["Answered", "Unanswered"] as const;

const evaluationCriterionSchema = new mongoose.Schema(
  {
    score: {
      type: Number,
      default: 0,
      validate: Number.isInteger,
      min: [0, "Criterion score cannot be below 0"],
      max: [100, "Criterion score cannot exceed 100"],
    },
    evaluation: { type: String, default: "", trim: true },
  },
  { _id: false },
);

const questionEvaluationSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: MOCK_QUESTION_ANSWER_STATUSES,
      default: null,
    },
    score: {
      type: Number,
      default: null,
      validate: (value: number | null) =>
        value === null || (Number.isInteger(value) && value >= 0 && value <= 100),
      min: [0, "Question score cannot be below 0"],
      max: [100, "Question score cannot exceed 100"],
    },
    correctness: { type: evaluationCriterionSchema, default: () => ({}) },
    relevance: { type: evaluationCriterionSchema, default: () => ({}) },
    technical_understanding: {
      type: evaluationCriterionSchema,
      default: () => ({}),
    },
    completeness: { type: evaluationCriterionSchema, default: () => ({}) },
    clarity: { type: evaluationCriterionSchema, default: () => ({}) },
    model_answer: { type: String, default: "", trim: true },
    explanation: { type: String, default: "", trim: true },
    feedback: { type: String, default: "", trim: true },
    strengths: { type: [{ type: String, trim: true }], default: [] },
    weaknesses: { type: [{ type: String, trim: true }], default: [] },
    improvement_suggestion: { type: String, default: "", trim: true },
    improvement_suggestions: {
      type: [{ type: String, trim: true }],
      default: [],
    },
  },
  { _id: false },
);

const mockInterviewQuestionSchema = new mongoose.Schema(
  {
    question_number: {
      type: Number,
      required: true,
      validate: Number.isInteger,
      min: 1,
      max: MOCK_INTERVIEW_QUESTION_COUNT,
    },
    // questionId matches the subdocument _id for API compatibility.
    questionId: { type: String, required: true, trim: true },
    questionText: { type: String, required: true, trim: true },
    topic: { type: String, required: true, trim: true, maxlength: 80 },
    difficulty: {
      type: String,
      enum: MOCK_INTERVIEW_DIFFICULTIES,
      required: true,
    },
    questionType: {
      type: String,
      enum: MOCK_INTERVIEW_QUESTION_TYPES,
      required: true,
    },
    modelAnswer: { type: String, required: true, trim: true },
    // Legacy names remain stored for existing evaluation and report code.
    question: { type: String, required: true, trim: true },
    // Keep this private until the interview is submitted so it can be shown
    // in the results for both answered and unanswered questions.
    model_answer: { type: String, required: true, trim: true },
    candidate_answer: { type: String, default: "", trim: true },
    answered: { type: Boolean, default: false },
    is_adaptive_follow_up: { type: Boolean, default: false },
    follow_up_decision_made: { type: Boolean, default: false },
    evaluation: {
      type: questionEvaluationSchema,
      default: () => ({}),
    },
  },
  { _id: true, timestamps: { createdAt: true, updatedAt: false } },
);

const reportQuestionFeedbackSchema = new mongoose.Schema(
  {
    question_number: { type: Number, required: true, min: 1, max: 15 },
    status: { type: String, enum: MOCK_QUESTION_ANSWER_STATUSES, required: true },
    score: { type: Number, required: true, min: 0, max: 100 },
    correctness: { type: evaluationCriterionSchema, required: true },
    relevance: { type: evaluationCriterionSchema, required: true },
    technical_understanding: { type: evaluationCriterionSchema, required: true },
    completeness: { type: evaluationCriterionSchema, required: true },
    clarity: { type: evaluationCriterionSchema, required: true },
    strengths: { type: [{ type: String, trim: true }], default: [] },
    weaknesses: { type: [{ type: String, trim: true }], default: [] },
    feedback: { type: String, required: true, trim: true },
    explanation: { type: String, required: true, trim: true },
    model_answer: { type: String, required: true, trim: true },
    improvement_suggestion: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const finalReportSchema = new mongoose.Schema(
  {
    overall_score: { type: Number, required: true, min: 0, max: 100 },
    total_questions: { type: Number, required: true, default: 15, min: 15, max: 15 },
    answered_count: { type: Number, required: true, min: 0, max: 15 },
    unanswered_count: { type: Number, required: true, min: 0, max: 15 },
    summary: { type: String, default: "", trim: true },
    strengths: { type: [{ type: String, trim: true }], default: [] },
    weaknesses: { type: [{ type: String, trim: true }], default: [] },
    improvement_suggestions: {
      type: [{ type: String, trim: true }],
      default: [],
    },
    question_feedback: {
      type: [reportQuestionFeedbackSchema],
      default: [],
      validate: {
        validator: (feedback: unknown) =>
          Array.isArray(feedback) && feedback.length === MOCK_INTERVIEW_QUESTION_COUNT,
        message: `The final report must contain feedback for all ${MOCK_INTERVIEW_QUESTION_COUNT} questions.`,
      },
    },
  },
  { _id: false },
);

const mockInterviewSchema = new mongoose.Schema(
  {
    // MongoDB's generated _id is the interview ID.
    candidate_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    // Optional job context used to tailor the interview questions.
    job_post_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "JobPost",
      default: null,
    },
    target_role: {
      type: String,
      required: [true, "Target role is required"],
      trim: true,
      maxlength: [150, "Target role cannot exceed 150 characters"],
    },
    questions: {
      type: [mockInterviewQuestionSchema],
      required: true,
      default: undefined,
      validate: {
        validator: (questions: unknown) =>
          Array.isArray(questions) &&
          questions.length === MOCK_INTERVIEW_QUESTION_COUNT &&
          questions.every(
            (question: unknown, index: number) =>
              typeof question === "object" &&
              question !== null &&
              "question_number" in question &&
              question.question_number === index + 1,
          ),
        message: `An interview must contain exactly ${MOCK_INTERVIEW_QUESTION_COUNT} questions numbered 1 through ${MOCK_INTERVIEW_QUESTION_COUNT}.`,
      },
    },
    startedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    deadline: {
      type: Date,
      required: true,
      validate: {
        validator: function (this: mongoose.Document, value: Date) {
          const startedAt = (this as mongoose.Document & { startedAt?: Date })
            .startedAt;
          return (
            startedAt instanceof Date &&
            value instanceof Date &&
            value.getTime() - startedAt.getTime() === MOCK_INTERVIEW_DURATION_MS
          );
        },
        message: "The interview deadline must be 30 minutes after it starts.",
      },
    },
    submittedAt: { type: Date, default: null },
    status: {
      type: String,
      enum: {
        values: MOCK_INTERVIEW_STATUSES,
        message: "{VALUE} is not a valid mock interview status",
      },
      default: "in_progress",
      required: true,
    },
    adaptive_follow_up_count: {
      type: Number,
      default: 0,
      min: 0,
      max: 3,
      validate: Number.isInteger,
    },
    overall_score: {
      type: Number,
      default: null,
      validate: (value: number | null) =>
        value === null || (Number.isInteger(value) && value >= 0 && value <= 100),
      min: [0, "Score cannot be below 0"],
      max: [100, "Score cannot exceed 100"],
    },
    final_report: {
      type: finalReportSchema,
      default: null,
    },
    // Retained for compatibility with the existing mock interview scaffold.
    current_difficulty: {
      type: Number,
      validate: Number.isInteger,
      default: 1,
      min: [1, "Difficulty cannot be below 1"],
      max: [10, "Difficulty cannot exceed 10"],
    },
    weakness_areas: {
      type: [{ type: String, trim: true }],
      default: [],
    },
    endedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// Candidate history, newest first; the second index supports deadline scans.
mockInterviewSchema.index({ candidate_id: 1, startedAt: -1 });
mockInterviewSchema.index({ status: 1, deadline: 1 });

export type MockInterviewDocument = mongoose.Document &
  mongoose.InferSchemaType<typeof mockInterviewSchema>;
export type IMockInterview = mongoose.InferSchemaType<
  typeof mockInterviewSchema
>;
export const MockInterview = mongoose.model(
  "MockInterview",
  mockInterviewSchema,
);
