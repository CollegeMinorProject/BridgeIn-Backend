import { UnrecoverableError, Worker } from "bullmq";
import { sendEmail } from "../../utils/Mail.util";
import redisConfig from "../../config/redis.config";
import { 
  createNotification, 
  processPostDeletionCleanup, 
  processPostUpdateCleanup 
} from "../functions/queueFunctions";
import { createNotification, type ForCreateNotification } from "../functions/queueFunctions";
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
  { connection: redisConfig },
);
notificationWorker.on("completed", (job) => {
  console.log(`Notification Job ${job.id} completed successfully!`);
  {
    connection: redisConfig,
    removeOnComplete: completedJobRetention,
    removeOnFail: failedJobRetention,
  },
);

emailWorker.on("failed", (job, error) => {
  if (job && job.finishedOn === undefined) return;
  const reason = error instanceof UnrecoverableError && error.message === expiredOtp
    ? expiredOtp
    : "EMAIL_DELIVERY_FAILED";
  console.error("Queue job failed", { queue: emailWorker.name, jobId: job?.id, reason });
});

notificationWorker.on("failed", (job, err) => {
  console.error(`Notification Job ${job?.id} failed with error:`, err.message);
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
  },
  { connection: redisConfig },
);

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

for (const worker of [emailWorker, notificationWorker]) {
  worker.on("error", () => {
    console.error("Queue worker error", { queue: worker.name, reason: "WORKER_ERROR" });
  });
}
