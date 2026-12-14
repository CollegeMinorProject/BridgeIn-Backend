import { Router } from "express";
import { isLoggedInMiddleWare } from "../middleware/isLoggedIn";
<<<<<<< HEAD
import {
  createPost,
  likePost,
  unlikePost,
  likeAndDislike,
  getLikeDetails,
  postDetails,
  deletePost,
  updatePost,
} from "../controllers/Post/post.controller";
import { upload } from "../middleware/multer.middleware";
import { searchJobs } from "../controllers/search.controller";
=======
import { createPost,likePost,unlikePost,getLikeDetails,} from "../controllers/Post/post.controller";
import { upload } from "../middleware/multer.middleware";

>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39

// Your new controller imports
import {
  createJob,
  getJobs,
<<<<<<< HEAD
  getJob,
=======
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
  updateJobStatus,
  deleteJob,
} from "../controllers/Post/job.controller";
import {
  addComment,
  getCommentsByPost,
  deleteComment,
} from "../controllers/Post/comment.controller";

const router = Router();

// Activate the REAL authentication middleware so it reads your Postman access token
router.use(isLoggedInMiddleWare);

// Friend's existing post route
router.post("/create", upload.single("photo"), createPost);

<<<<<<< HEAD
// Delete and Update Post routes
router.delete("/:postId", deletePost);
router.patch("/:postId", upload.single("photo"), updatePost);

// Like and Unlike routes
router.post("/:postId/like", likePost);
router.delete("/:postId/like", unlikePost);
router.post("/:postId/likeanddislike", likeAndDislike);
=======
// Like and Unlike routes
router.post("/:postId/like", likePost);
router.delete("/:postId/like", unlikePost);
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39

// Get like details
router.get("/:postId/likes", getLikeDetails);

// Your new Comment routes
router.post("/:postId/comments", addComment);
router.get("/:postId/comments", getCommentsByPost);
router.delete("/comments/:commentId", deleteComment);

// Your new Job routes
router.post("/jobs", createJob);
router.get("/jobs", getJobs);
<<<<<<< HEAD
router.get("/jobs/search", searchJobs);
router.get("/jobs/:jobId", getJob);
router.patch("/jobs/:jobId", updateJobStatus);
router.get("/:postId", postDetails);
router.delete("/jobs/:jobId", deleteJob);

export default router;
=======
router.patch("/jobs/:jobId", updateJobStatus);
router.delete("/jobs/:jobId", deleteJob);

export default router;
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
