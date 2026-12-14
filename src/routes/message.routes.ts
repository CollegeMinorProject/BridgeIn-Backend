import { Router } from "express";
import {
  sendMessage,
  getMessages,
} from "../controllers/Message/message.controller";
import { isLoggedInMiddleWare } from "../middleware/isLoggedIn";

const router = Router();
router.use(isLoggedInMiddleWare);
router.get("/:id", getMessages);
router.post("/send", sendMessage);

export default router;
