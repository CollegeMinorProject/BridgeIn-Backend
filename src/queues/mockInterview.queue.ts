import { Queue } from "bullmq";
import redisConfig from "../config/redis.config";
import { completedJobRetention, failedJobRetention } from "./queuePolicy";

export const MOCK_INTERVIEW_QUEUE = "mock-interview-queue";
export type MockInterviewJobData = { interviewId: string };

const producerRedis = redisConfig.duplicate({
  maxRetriesPerRequest: 0,
  enableOfflineQueue: false,
  commandTimeout: 2_000,
});
producerRedis.on("error", () =>
  console.error("Mock interview queue Redis error"),
);

const mockInterviewQueue = new Queue<MockInterviewJobData>(
  MOCK_INTERVIEW_QUEUE,
  {
    connection: producerRedis,
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: "exponential", delay: 1_000 },
      removeOnComplete: completedJobRetention,
      removeOnFail: failedJobRetention,
    },
  },
);

function ensureQueueReady() {
  if (producerRedis.status !== "ready") {
    throw new Error("Mock interview processing is temporarily unavailable.");
  }
}

export async function scheduleMockInterviewAutoSubmit(
  interviewId: string,
  deadline: Date,
  retryKey?: string,
) {
  ensureQueueReady();
  const delay = Math.max(0, deadline.getTime() - Date.now());
  return mockInterviewQueue.add(
    "auto-submit",
    { interviewId },
    {
      jobId: retryKey
        ? `mock-interview-auto-${interviewId}-${retryKey}`
        : `mock-interview-auto-${interviewId}`,
      delay,
    },
  );
}

export async function enqueueMockInterviewEvaluation(interviewId: string) {
  ensureQueueReady();
  return mockInterviewQueue.add(
    "evaluate",
    { interviewId },
    {
      // A single evaluation attempt avoids duplicate paid AI calls. Failures
      // are recorded on the interview for an explicit retry policy later.
      attempts: 1,
      jobId: `mock-interview-evaluate-${interviewId}`,
    },
  );
}
