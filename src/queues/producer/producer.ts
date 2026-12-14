import { Queue } from "bullmq";
<<<<<<< HEAD
import { Types } from "mongoose";
import redisConfig from "../../config/redis.config";
import type { ForCreateNotification } from "../functions/queueFunctions";
import {
  completedJobRetention,
  failedJobRetention,
  type EmailJobData,
} from "../queuePolicy";

const defaultJobOptions = {
  attempts: 3,
  backoff: { type: "exponential", delay: 500 },
  removeOnComplete: completedJobRetention,
  removeOnFail: failedJobRetention,
};
// HTTP handlers enqueue jobs. Bound Redis waits here while workers continue
// using the shared connection configured for unlimited retries.
const producerRedis = redisConfig.duplicate({
  maxRetriesPerRequest: 0,
  enableOfflineQueue: false,
  commandTimeout: 2_000,
});
producerRedis.on("error", () => console.error("Queue producer Redis error"));

const emailQueue = new Queue<EmailJobData>("email-queue", {
  connection: producerRedis,
  defaultJobOptions,
});
const notificationQueue = new Queue<ForCreateNotification>(
  "notification-queue",
  {
    connection: producerRedis,
    defaultJobOptions,
  },
);

// New queue for handling post deletions and Cloudinary cleanup
const postQueue = new Queue("post-queue", {
  connection: redisConfig,
});

function ensureProducerReady() {
  if (producerRedis.status !== "ready")
    throw new Error("Queue is temporarily unavailable");
}

export async function emailEnqueue(to: string, sub: string, html: string) {
  ensureProducerReady();
  await emailQueue.add("email", { to, sub, html });
}

export async function otpEmailEnqueue(
  to: string,
  sub: string,
  html: string,
  expiresAt: number,
) {
  ensureProducerReady();
  await emailQueue.add(
    "otp-email",
    { to, sub, html, expiresAt },
    {
      removeOnComplete: true,
      removeOnFail: true,
    },
  );
}

export async function notificationEnque(params: ForCreateNotification) {
  if (params.recipient_id === params.sender_id) return;
  try {
    ensureProducerReady();
    const notificationId = new Types.ObjectId().toHexString();
    await notificationQueue.add(
      "notification",
      { ...params, notificationId },
      { jobId: notificationId },
    );
  } catch {
    console.error("Could not queue notification", { type: params.type });
  }
}
// New enqueue function for post background tasks
export async function postCleanupEnqueue(jobName: string, data: any) {
  const res = await postQueue.add(jobName, data, {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 500,
    },
    removeOnComplete: true, // Keeps Redis memory clean
    removeOnFail: false, // Retains failed jobs for debugging
  });
  console.log(`Job ${jobName} added to Post Queue`, res.id);
=======
import redisConfig from "../../config/redis.config";
import type { ForCreateNotification } from "../functions/queueFunctions";
const emailQueue = new Queue("email-queue", {
  connection: redisConfig,
});
const notificationQueue = new Queue("notification-queue", {
  connection: redisConfig,
});
export async function emailEnqueue(to: string, sub: string, html: string) {
  const res = await emailQueue.add(
    "email",
    { to, sub, html },
    {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 500,
      },
    },
  );
  console.log("Job added to Queue", res.id);
}
export async function notificationEnque(params: ForCreateNotification) {
  const res = await notificationQueue.add(
    "notification",
    {
      ...params,
    },
    {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 500,
      },
    },
  );
  console.log("Job added to Queue", res.id);
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
}
