<<<<<<< HEAD
import { UnrecoverableError, Worker } from "bullmq";
import { MockInterview } from "../../models/mockInterview.model";
import { evaluateMockInterview } from "../../services/mockInterviewEvaluation.service";
import { processMockInterviewAutoSubmit } from "../../services/mockInterviewSubmission.service";
import { sendEmail } from "../../utils/Mail.util";
import redisConfig from "../../config/redis.config";
import {
  MOCK_INTERVIEW_QUEUE,
  type MockInterviewJobData,
} from "../mockInterview.queue";
import {
  createNotification,
  processPostDeletionCleanup,
  processPostUpdateCleanup,
  type ForCreateNotification,
} from "../functions/queueFunctions";
import { chatRoom } from "../../config/chatSocket";
import { getIO } from "../../config/socket.config";
import {
  completedJobRetention,
  failedJobRetention,
  OTP_LIFETIME_MS,
  type EmailJobData,
} from "../queuePolicy";

const expiredOtp = "OTP_EXPIRED";

export const emailWorker = new Worker<EmailJobData>(
  "email-queue",
  async (job) => {
    const { to, sub, html, expiresAt } = job.data;
    const isOtp = job.name === "otp-email" || sub === "Email Verification OTP" || sub === "Verify your email";
    if (isOtp) {
      job.opts.removeOnComplete = true;
      job.opts.removeOnFail = true;
      // Pre-upgrade OTP jobs lack an explicit expiry. Use their enqueue time.
      const deadline = expiresAt ?? (job.name === "otp-email" ? NaN : job.timestamp + OTP_LIFETIME_MS);
      if (!Number.isFinite(deadline) || Date.now() >= deadline) {
        throw new UnrecoverableError(expiredOtp);
      }
    }
    try {
      await sendEmail(to, sub, html);
    } catch {
      throw new Error("EMAIL_DELIVERY_FAILED");
    }
  },
  {
    connection: redisConfig,
    removeOnComplete: completedJobRetention,
    removeOnFail: failedJobRetention,
  },
);

export const notificationWorker = new Worker<ForCreateNotification>(
  "notification-queue",
  async (job) => {
    let notification;
    try {
      notification = await createNotification(job.data);
    } catch {
      throw new Error("NOTIFICATION_WRITE_FAILED");
    }
    if (!notification) return;
    try {
      getIO().to(chatRoom(job.data.recipient_id)).emit("notification:created");
    } catch {
      console.error("Could not emit saved notification");
    }
  },
  {
    connection: redisConfig,
    removeOnComplete: completedJobRetention,
    removeOnFail: failedJobRetention,
  },
);

export const mockInterviewWorker = new Worker<MockInterviewJobData>(
  MOCK_INTERVIEW_QUEUE,
  async (job) => {
    const { interviewId } = job.data;

    if (job.name === "auto-submit") {
      await processMockInterviewAutoSubmit(interviewId);
      return;
    }

    if (job.name === "evaluate") {
      const interview = await MockInterview.findOne({
        _id: interviewId,
        status: "evaluating",
      });
      if (!interview) return;

      const evaluation = await evaluateMockInterview(interview);
      const evaluationUpdates: Record<string, unknown> = {
        status: "completed",
        overall_score: evaluation.overall_score,
        final_report: evaluation.final_report,
      };
      for (const item of evaluation.question_evaluations) {
        evaluationUpdates[`questions.${item.question_number - 1}.evaluation`] =
          item.evaluation;
      }
      await MockInterview.findOneAndUpdate(
        { _id: interviewId, status: "evaluating" },
        { $set: evaluationUpdates },
        { runValidators: true },
      );
    }
  },
  {
    connection: redisConfig,
    removeOnComplete: completedJobRetention,
    removeOnFail: failedJobRetention,
  },
);

mockInterviewWorker.on("failed", (job, error) => {
  if (
    !job ||
    job.name !== "evaluate" ||
    job.attemptsMade < Number(job.opts.attempts ?? 1)
  ) {
    return;
  }
  void MockInterview.updateOne(
    { _id: job.data.interviewId, status: "evaluating" },
    { $set: { status: "evaluation_failed" } },
  ).catch(() => {
    console.error("Could not mark mock interview evaluation as failed");
  });
  console.error("Mock interview evaluation failed after retries", {
    interviewId: job.data.interviewId,
    message: error.message,
  });
});
notificationWorker.on("completed", (job) => {
  console.log(`Notification Job ${job.id} completed successfully!`);
});

emailWorker.on("failed", (job, error) => {
  if (job && job.finishedOn === undefined) return;
  const reason = error instanceof UnrecoverableError && error.message === expiredOtp
    ? expiredOtp
    : "EMAIL_DELIVERY_FAILED";
  console.error("Queue job failed", { queue: emailWorker.name, jobId: job?.id, reason });
});

// New worker to handle background cleanup for posts
export const postWorker = new Worker(
  "post-queue",
  async (job) => {
    console.log(`Processing post background task: ${job.name}`);
    
    switch (job.name) {
      case "delete-post-cleanup":
        await processPostDeletionCleanup(job.data);
        break;
      case "update-post-cleanup":
        await processPostUpdateCleanup(job.data);
        break;
      default:
        console.warn(`No handler found for job: ${job.name}`);
    }
=======
import { Worker } from "bullmq";
import { sendEmail } from "../../utils/Mail.util";
import redisConfig from "../../config/redis.config";
import { createNotification } from "../functions/queueFunctions";

export const emailWorker = new Worker(
  "email-queue",
  async (job) => {
    console.log(`Processing email job: ${job.id}`);
    await sendEmail(job.data.to, job.data.sub, job.data.html);
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
  },
  { connection: redisConfig },
);

<<<<<<< HEAD
postWorker.on("completed", (job) => {
  console.log(`Post Job ${job.id} (${job.name}) completed!`);
});

postWorker.on("failed", (job, err) => {
  console.error(`Post Job ${job?.id} (${job?.name}) failed with error:`, err.message);
});
notificationWorker.on("failed", (job) => {
  if (job && job.finishedOn === undefined) return;
  console.error("Queue job failed", {
    queue: notificationWorker.name,
    jobId: job?.id,
    reason: "NOTIFICATION_WRITE_FAILED",
  });
});

for (const worker of [emailWorker, notificationWorker, mockInterviewWorker]) {
  worker.on("error", () => {
    console.error("Queue worker error", { queue: worker.name, reason: "WORKER_ERROR" });
  });
}
=======
emailWorker.on("completed", (job) => {
  console.log(`Email Job ${job.id} completed successfully!`);
});

emailWorker.on("failed", (job, err) => {
  console.error(`Email Job ${job?.id} failed with error:`, err.message);
});

export const notificationWorker = new Worker(
  "notification-queue",
  async (job) => {
    console.log(`Processing notification job: ${job.id}`);
    await createNotification({ ...job.data });
  },
  { connection: redisConfig }, // FIX: Added redis connection here
);

notificationWorker.on("completed", (job) => {
  console.log(`Notification Job ${job.id} completed successfully!`);
});

notificationWorker.on("failed", (job, err) => {
  console.error(`Notification Job ${job?.id} failed with error:`, err.message);
});
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
