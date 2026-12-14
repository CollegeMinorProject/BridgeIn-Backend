import { Request, Response } from "express";
import {
  loginSchema,
<<<<<<< HEAD
  LogInWithOtpSchema,
  OnlyEmailSchema,
=======
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
  RegisterEmailOTPVerificationSchema,
  registerSchema,
  zodHandleOTPSchema,
  zodisEmail,
} from "./auth.schema";
import { asyncHandler } from "../../utils/ErrorHandling.ts/asyncHandler";
import { ApiError } from "../../utils/ErrorHandling.ts/APIError";
import getGoogleClient from "../../utils/getGoogleClient";
import { ApiResponse } from "../../utils/ErrorHandling.ts/APIResponse";

import {
  GenerateResetPasswordLinkService,
  getMe,
  getNewAccessTokenService,
  googleAuthCallBackService,
  logInService,
  logOutService,
  registerUser,
  ResetPasswordService,
  sendRegisterMail,
  setLogInOTP,
  validateLogInOTP,
} from "../../services/AuthServices";
import {
  setAccessTokenInCookies,
  setRefreshTokenAndAccessTokenInCookies,
} from "../../utils/token.util";
//working
export const registerHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const result = registerSchema.safeParse(req.body);
    if (!result.success) {
      throw new ApiError(403, "Invalid Request");
    }
    result.data.email = result.data.email.trim().toLowerCase();
    await sendRegisterMail(result.data);
    return res
      .status(201)
      .json(new ApiResponse(201, {}, "User Registered Email Send"));
  },
);
//working
export const verifyEmailHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const result = RegisterEmailOTPVerificationSchema.safeParse(req.body);
    if (!result.success) {
      throw new ApiError(403, "Invalid Request");
    }
    let { refreshToken, accessToken } = await registerUser(
<<<<<<< HEAD
      result.data.email.trim().toLowerCase(),
=======
      result.data.email,
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
      result.data.otp,
    );
    setRefreshTokenAndAccessTokenInCookies(res, refreshToken, accessToken);
    return res
      .status(201)
      .json(
        new ApiResponse(
          201,
          { accessToken, refreshToken },
          "User Email Verified",
        ),
      );
  },
);
//working
export const loginHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const zvarification = loginSchema.safeParse(req.body);
    if (!zvarification.success) {
      throw new ApiError(400, "Invalid credential");
    }
    zvarification.data.email = zvarification.data.email.toLowerCase().trim();
    let { refreshToken, accessToken } = await logInService(zvarification.data);
    setRefreshTokenAndAccessTokenInCookies(res, refreshToken, accessToken);
    return res
      .status(200)
      .json(
        new ApiResponse(200, { accessToken, refreshToken }, "logIn success"),
      );
  },
);
//working
export const getNewAccessToken = asyncHandler(
  async (req: Request, res: Response) => {
    const token = req.cookies?.refreshToken as string | undefined;
    if (!token) {
      throw new ApiError(401, "Refresh token is missing");
    }
    const newAccessToken = await getNewAccessTokenService(token);
    setAccessTokenInCookies(res, newAccessToken);
    return res
      .status(200)
      .json(
        new ApiResponse(200, { accessToken: newAccessToken }, "logIn success"),
      );
  },
);
//working
export const logoutHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const id = req.user as string;
    await logOutService(res, id);
    return res.status(200).json({
      message: "Logged out",
    });
  },
);
//working
<<<<<<< HEAD
export const GenerateResetPasswordlinkHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const zvarification = OnlyEmailSchema.safeParse(req.body);
    if (!zvarification.success) {
      throw new ApiError(400, "Invalid credential");
    }
    const { email } = zvarification.data;
    const normalizedEmail = email.toLowerCase().trim();
    await GenerateResetPasswordLinkService(normalizedEmail);
=======
export const GenerateResetPasswordlink = asyncHandler(
  async (req: Request, res: Response) => {
    const zvarification = loginSchema.safeParse(req.body);
    if (!zvarification.success) {
      throw new ApiError(400, "Invalid credential");
    }
    const { email, password } = zvarification.data;
    const normalizedEmail = email.toLowerCase().trim();
    await GenerateResetPasswordLinkService(normalizedEmail, password);
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
    return res
      .status(201)
      .json(new ApiResponse(201, {}, "Reset Password Link send"));
  },
);
//working
<<<<<<< HEAD
export const ResetPassword = asyncHandler(async (req: Request, res: Response) => {
  const zvarification = LogInWithOtpSchema.safeParse(req.body);
  if (!zvarification.success) {
    throw new ApiError(400, "Invalid credential");
  }
  const { email, password, otp } = zvarification.data;
  await ResetPasswordService(email.trim().toLowerCase(), password, otp);
  return res.status(201).json(new ApiResponse(201, "Password Reset"));
});
=======
export const ResetPassword = async (req: Request, res: Response) => {
  const token = req.query.token as string | undefined;
  if (!token) {
    throw new ApiError(401, "Invalid Request");
  }
  await ResetPasswordService(token);
  return res.status(201).json(new ApiResponse(201, "Password Reset"));
};
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
//working
export const googleAuthStartHandler = asyncHandler(
  async (_req: Request, res: Response) => {
    const client = getGoogleClient();

    const url = client.generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      scope: ["openid", "email", "profile"],
    });
    console.log(url);
    res.redirect(url);
  },
);
export const googleAuthCallBackHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const code = req.body.code;
    if (!code) {
      throw new ApiError(400, "Missing code in callback");
    }
<<<<<<< HEAD
    const accessToken = await googleAuthCallBackService(res, code);
    res.status(200).json(new ApiResponse(200, { accessToken }, "Logged In"));
=======
    await googleAuthCallBackService(res, code);
    res.status(200).json(new ApiResponse(200, "Logged In"));
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
  },
);
export const sendLogInWithOTPEmailHandler = asyncHandler(
  async (req: Request, res: Response) => {
    let email = req.body.email;
    let verification = zodisEmail.safeParse(email);
    if (!verification.success) {
      throw new ApiError(400, "Bad Request");
    }
<<<<<<< HEAD
    await setLogInOTP(verification.data.trim().toLowerCase());
=======
    await setLogInOTP(email);
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
    res.status(200).json(new ApiResponse(200, "OTP send to your email"));
  },
);
export const verifyOTPHandler = asyncHandler(
  async (req: Request, res: Response) => {
    let verification = zodHandleOTPSchema.safeParse(req.body);
    if (!verification.success) {
      throw new ApiError(400, "Bad Request");
    }
    let { refreshToken, accessToken } = await validateLogInOTP(
<<<<<<< HEAD
      verification.data.email.trim().toLowerCase(),
=======
      verification.data.email,
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
      verification.data.otp,
    );
    setRefreshTokenAndAccessTokenInCookies(res, refreshToken, accessToken);
    return res
      .status(200)
      .json(
        new ApiResponse(200, { accessToken, refreshToken }, "logIn success"),
      );
  },
);
export const Me = asyncHandler(async (req: Request, res: Response) => {
  let id = (req as any).user;
  let data = await getMe(id);
  res.status(200).json(new ApiResponse(200, data, "Sucess"));
});
