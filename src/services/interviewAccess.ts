import { Types } from "mongoose";
import { JobApplication } from "../models/jobApplication.model";
import { JobPost } from "../models/jobPost.model";
import { ApiError } from "../utils/ErrorHandling.ts/APIError";

export async function verifyInterviewAccess(roomId: unknown, userId: string | undefined) {
  if (!userId) throw new ApiError(401, "Sign in to join the interview.");
  const unavailable = () => new ApiError(404, "This interview is unavailable for your account.");
  if (typeof roomId !== "string" || !Types.ObjectId.isValid(roomId)) throw unavailable();

  const application = await JobApplication.findById(roomId)
    .select("candidate_id job_post_id status interviewAt").lean();
  if (!application || application.status !== "interview_scheduled" || !application.interviewAt) {
    throw unavailable();
  }

  if (String(application.candidate_id) !== userId &&
      !await JobPost.exists({ _id: application.job_post_id, posted_by: userId })) {
    throw unavailable();
  }
  if (application.interviewAt.getTime() > Date.now()) {
    throw new ApiError(409, "Your interview has not started yet. Try again at the scheduled time.");
  }
  return String(application._id);
}
