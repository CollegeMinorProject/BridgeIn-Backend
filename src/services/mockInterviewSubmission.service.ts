import { MockInterview } from "../models/mockInterview.model";
import {
  enqueueMockInterviewEvaluation,
  scheduleMockInterviewAutoSubmit,
} from "../queues/mockInterview.queue";

/**
 * Process a due timer job. The database transition is conditional, so a
 * manual submit, a retry, and this timer can safely race one another.
 */
export async function processMockInterviewAutoSubmit(interviewId: string) {
  const current = await MockInterview.findById(interviewId)
    .select("status deadline")
    .lean();
  if (!current) return;

  if (current.status === "in_progress") {
    const now = new Date();
    if (current.deadline.getTime() > now.getTime()) {
      // BullMQ should not run early, but re-schedule safely if clocks differ.
      await scheduleMockInterviewAutoSubmit(
        interviewId,
        current.deadline,
        String(now.getTime()),
      );
      return;
    }

    await MockInterview.findOneAndUpdate(
      {
        _id: interviewId,
        status: "in_progress",
        deadline: { $lte: now },
      },
      {
        $set: {
          status: "evaluating",
          submittedAt: current.deadline,
          endedAt: current.deadline,
        },
      },
    );
  }

  // A retry also repairs the case where status changed but queue enqueueing
  // was interrupted. Deterministic job IDs make evaluation enqueue idempotent.
  const latest = await MockInterview.findById(interviewId)
    .select("status")
    .lean();
  if (latest?.status === "evaluating") {
    await enqueueMockInterviewEvaluation(interviewId);
  }
}
