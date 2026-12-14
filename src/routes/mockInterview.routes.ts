import { Router } from "express";
import {
  advanceMockInterview,
  getMockInterviewSession,
  getMockInterviewHistory,
  getMockInterviewReport,
  saveMockInterviewAnswer,
  startMockInterview,
  submitMockInterview,
} from "../controllers/MockInterview/mockInterview.controller";
import { isLoggedInMiddleWare } from "../middleware/isLoggedIn";

const router = Router();
router.use(isLoggedInMiddleWare);
router.post("/", startMockInterview);
router.get("/", getMockInterviewHistory);
router.get("/:interviewId", getMockInterviewSession);
router.patch("/:interviewId/questions/:questionId/answer", saveMockInterviewAnswer);
router.post("/:interviewId/questions/:questionId/advance", advanceMockInterview);
router.post("/:interviewId/submit", submitMockInterview);
router.get("/:interviewId/report", getMockInterviewReport);

export default router;
