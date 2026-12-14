import express from "express";
import cookieParser from "cookie-parser";
import authRouter from "./routes/auth.routes";
import postRouter from "./routes/post.routes";
import userRouter from "./routes/user.routes";
import messageRouter from "./routes/message.routes";
<<<<<<< HEAD
import notificationRouter from "./routes/notification.routes";
=======
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
import cors from "cors"; //CORS = Cross-Origin Resource Sharing.
/*This creates an Express application.
Think of app as the main brain of your backend.
All routes, middlewares, and settings will be attached to this app object.*/
<<<<<<< HEAD
import recruiterRequestRouter from "./routes/recruiterRequest.routes";
import applicationRouter from "./routes/application.routes";
import followerRouter from "./routes/follower.routes";
import resumeRoutes from "./routes/resume.routes";
import mockInterviewRoutes from "./routes/mockInterview.routes";
import { productRateLimiter } from "./middleware/RateLimitter";
=======
import applicationRouter from "./routes/application.routes";
import resumeRoutes from "./routes/resume.routes";
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39



const app = express();
<<<<<<< HEAD
// Keep forwarded IPs untrusted unless the deployment explicitly configures
// its proxy addresses or a fixed number of proxy hops.
const trustedProxy = process.env.TRUST_PROXY?.trim();
if (trustedProxy) {
  app.set("trust proxy", /^\d+$/.test(trustedProxy) ? Number(trustedProxy) : trustedProxy);
}
=======
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    credentials: true,
  }),
);
<<<<<<< HEAD
app.use(productRateLimiter);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use("/auth", authRouter); //no prefix
app.use("/post", postRouter); //all routes starts with /post
app.use("/user", userRouter); //all routes starts with /user
app.use("/follower", followerRouter);
app.use("/message", messageRouter); //all routes starts with /message
app.use("/notifications", notificationRouter);
app.use("/api/applications", applicationRouter);
app.use("/api/recruiter-requests", recruiterRequestRouter);
// Add this with your other app.use(...) lines:
app.use("/api/v1/resume", resumeRoutes);
app.use("/api/v1/mock-interviews", mockInterviewRoutes);
=======
app.use(express.json()); //When the frontend sends data (for example during login or creating a post), that data comes in the request body.
//express.json() → Reads JSON data from the body and puts it in req.body.

app.use(express.urlencoded({ extended: true })); //express.urlencoded({ extended: true }) → Reads form data (like traditional HTML forms).
//Without these two lines, req.body would be empty.
app.use(cookieParser()); //This middleware allows your backend to easily read cookies sent by the browser.
//Cookies are often used to store the refresh token.
//After this line, you can access cookies using req.cookies.
//Mounting routes
/*If inside post.routes.ts there is a route router.post("/", createPost)
Then the final URL becomes: POST /post/
If inside job.routes.ts there is router.get("/", getAllJobs)
Final URL becomes: GET /api/jobs/
authRouter has no prefix, so its routes are used directly (for example /login, /register, etc.). */
app.use(authRouter); //no prefix
app.use("/post", postRouter); //all routes starts with /post
app.use("/user", userRouter); //all routes starts with /user
app.use("/message", messageRouter); //all routes starts with /message
app.use("/api/applications", applicationRouter);
// Add this with your other app.use(...) lines:
app.use("/api/v1/resume", resumeRoutes);
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
export default app; //We export the fully configured Express app so that index.ts can use it.

