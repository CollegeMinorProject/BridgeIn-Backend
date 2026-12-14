import { Router } from "express";
import {
  registerHandler,
  verifyEmailHandler,
  loginHandler,
  logoutHandler,
  googleAuthCallBackHandler,
  getNewAccessToken,
<<<<<<< HEAD
=======
  GenerateResetPasswordlink,
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
  ResetPassword,
  sendLogInWithOTPEmailHandler,
  verifyOTPHandler,
  Me,
<<<<<<< HEAD
  GenerateResetPasswordlinkHandler,
} from "../controllers/Auth/auth.controller";
import { isLoggedInMiddleWare } from "../middleware/isLoggedIn";
import {
  authRateLimiter,
  credentialRateLimiter,
  emailCodeRateLimiter,
} from "../middleware/RateLimitter";

const router = Router();
router.use(authRateLimiter);
//attached to frontend
//register login verifyEmail getNewAccessToken logout me gooogle/callback
//resently modified
router.post("/register", emailCodeRateLimiter, registerHandler);
router.post("/login", credentialRateLimiter, loginHandler);
router.post("/verifyEmail", credentialRateLimiter, verifyEmailHandler);
router.post("/getNewAccessToken", getNewAccessToken);
router.get("/logout", isLoggedInMiddleWare, logoutHandler);
router.post(
  "/generateResetPasswordOTP",
  emailCodeRateLimiter,
  GenerateResetPasswordlinkHandler,
);
router.post("/resetPassword", credentialRateLimiter, ResetPassword);
router.post(
  "/generateLogInOTP",
  emailCodeRateLimiter,
  sendLogInWithOTPEmailHandler,
);
router.post("/LogInWithOTP", credentialRateLimiter, verifyOTPHandler);
router.post(
  "/google/callback",
  credentialRateLimiter,
  googleAuthCallBackHandler,
);
=======
} from "../controllers/Auth/auth.controller";
import { isLoggedInMiddleWare } from "../middleware/isLoggedIn";
const router = Router();
router.post("/register", registerHandler);
router.post("/login", loginHandler);
router.post("/verifyEmail", verifyEmailHandler);
router.post("/getNewAccessToken", getNewAccessToken);
router.get("/logout", isLoggedInMiddleWare, logoutHandler);
router.post("/generateresetpasswordlink", GenerateResetPasswordlink);
router.get("/resetpassword", ResetPassword);
router.post("/google/callback", googleAuthCallBackHandler);
router.post("/set-OTP", sendLogInWithOTPEmailHandler);
router.post("/verifyOTP", verifyOTPHandler);
router.post("/logout", logoutHandler);
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
router.get("/me", isLoggedInMiddleWare, Me);
export default router;
