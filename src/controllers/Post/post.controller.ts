import { Request, Response } from "express";
import { ApiResponse } from "../../utils/ErrorHandling.ts/APIResponse";
import { asyncHandler } from "../../utils/ErrorHandling.ts/asyncHandler";
<<<<<<< HEAD
import { createPostSchema, updatePostSchema } from "./post.schema";
import { ApiError } from "../../utils/ErrorHandling.ts/APIError";
import { createPostService, 
         deletedPostService, 
         updatePostService
} from "../../services/Post.Services";
import like from "../../models/like.model";
import { Post } from "../../models/post.model";
import { User } from "../../models/user.model";
import { Types } from "mongoose";
import { notificationEnque } from "../../queues/producer/producer";
import { getSinglePost } from "../../services/UserServices";

export const postDetails = asyncHandler(async (req, res) => {
  if (!req.user) throw new ApiError(401, "Unauthorized");
  const { postId } = req.params;
  if (typeof postId !== "string" || !Types.ObjectId.isValid(postId)) {
    throw new ApiError(400, "Invalid post ID");
  }
  res.json(new ApiResponse(200, await getSinglePost(postId, req.user)));
});

function queuePostLike(postId: string, senderId: string, authorId: Types.ObjectId) {
  return notificationEnque({
    recipient_id: String(authorId), sender_id: senderId, type: "like",
    reference_type: "Post", reference_id: postId,
  });
}
=======
import { createPostSchema } from "./post.schema";
import { ApiError } from "../../utils/ErrorHandling.ts/APIError";
import { createPostService } from "../../services/Post.Services";
import like from "../../models/like.model";
import { Post } from "../../models/post.model";
import { User } from "../../models/user.model";
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39

//create post
export const createPost = asyncHandler(async (req: Request, res: Response) => {
  let file = req.file?.path;
  let result = createPostSchema.safeParse(req.body);
  if (!result.success) {
    throw new ApiError(403, "Invalid data");
  }
<<<<<<< HEAD
  if (!req.user) throw new ApiError(401, "Unauthorized");
  await createPostService(result.data.text, req.user, file);
=======
  try {
    await createPostService(result.data.text, req.user, file);
  } catch (error) {
    throw new ApiError(500, "Something went wrong");
  }
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { messsage: "Post created Sucessfully" },
        "reaching",
      ),
    );
});
// Like a post
export const likePost = asyncHandler(async (req: Request, res: Response) => {
  const postId = req.params.postId as string;
  const userId = req.user;

  if (!userId) {
    throw new ApiError(401, "Unauthorized");
  }

  const post = await Post.findById(postId);

  if (!post) {
    throw new ApiError(404, "Post not found");
  }

  const existingLike = await like.findOne({
<<<<<<< HEAD
    post_id: postId,
    liked_by: userId,
=======
    postid: postId,
    LikedBy: userId,
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
  });

  if (existingLike) {
    throw new ApiError(409, "You have already liked this post");
  }

  await like.create({
<<<<<<< HEAD
    post_id: postId,
    liked_by: userId,
  });
  await queuePostLike(postId, userId, post.belong_to);
=======
    postid: postId,
    LikedBy: userId,
  });
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39

  return res
    .status(201)
    .json(new ApiResponse(201, null, "Post liked successfully"));
});

// Unlike a post
export const unlikePost = asyncHandler(async (req: Request, res: Response) => {
  const postId = req.params.postId as string;
  const userId = req.user;

  if (!userId) {
    throw new ApiError(401, "Unauthorized");
  }
  const post = await Post.findById(postId);

  if (!post) {
    throw new ApiError(404, "Post not found");
  }
  const deletedLike = await like.findOneAndDelete({
<<<<<<< HEAD
    post_id: postId,
    liked_by: userId,
=======
    postid: postId,
    LikedBy: userId,
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
  });

  if (!deletedLike) {
    throw new ApiError(404, "Like not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, null, "Post unliked successfully"));
});

// Get like details
<<<<<<< HEAD
export const likeAndDislike = asyncHandler(async (req, res) => {
  const { postId } = req.params;
  const userId = req.user;
  const liked = req.body?.liked;
  if (!userId) throw new ApiError(401, "Unauthorized");
  if (typeof postId !== "string" || !Types.ObjectId.isValid(postId) || typeof liked !== "boolean") {
    throw new ApiError(400, "Invalid post or like state");
  }
  const post = await Post.findById(postId).select("belong_to").lean();
  if (!post) throw new ApiError(404, "Post not found");

  const pair = { post_id: postId, liked_by: userId };
  if (liked) {
    await like.init();
    try {
      const result = await like.updateOne(pair, { $setOnInsert: pair }, { upsert: true });
      if (result.upsertedCount) await queuePostLike(postId, userId, post.belong_to);
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === 11000)) throw error;
    }
  } else {
    await like.deleteOne(pair);
  }
  const [likesCount, ownLike] = await Promise.all([
    like.countDocuments({ post_id: postId }),
    like.exists(pair),
  ]);
  res.json(new ApiResponse(200, { likesCount, isLikedByMe: Boolean(ownLike) }));
});

=======
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
export const getLikeDetails = asyncHandler(
  async (req: Request, res: Response) => {
    const postId = req.params.postId as string;

    const post = await Post.findById(postId);

    if (!post) {
      throw new ApiError(404, "Post not found");
    }

<<<<<<< HEAD
    const likes = await like.find({ post_id: postId });

    const users = await User.find(
      { _id: { $in: likes.map((item) => item.liked_by) } },
=======
    const likes = await like.find({ postid: postId });

    const users = await User.find(
      { _id: { $in: likes.map((item: any) => item.LikedBy) } },
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
      "name avatar",
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        {
          totalLikes: likes.length,
          users,
        },
        "Like details retrieved successfully",
      ),
    );
  },
);
<<<<<<< HEAD

//delete post
export const deletePost = asyncHandler(async (req: Request, res: Response) => {
  const postId = req.params.postId as string;
  const userId = req.user as string;

  if (!userId) {
    throw new ApiError(401, "Unauthorized");
  }

  await deletedPostService(postId, userId);

  return res
    .status(200)
    .json(new ApiResponse(200, null, "Post deleted successfully"));
});

//update post
export const updatePost = asyncHandler(async (req: Request, res: Response) => {
  const postId = req.params.postId as string;
  const userId = req.user as string;
  const file = req.file?.path; 

  if (!userId) {
    throw new ApiError(401, "Unauthorized");
  }

  const parsedData = updatePostSchema.safeParse(req.body);
  if (!parsedData.success) {
    throw new ApiError(400, "Invalid data");
  }

  const updatedPost = await updatePostService(
    postId, 
    userId, 
    parsedData.data.text,
    file
  );

  return res
    .status(200)
    .json(new ApiResponse(200, updatedPost, "Post updated successfully"));
});
//delete post (deletes related likes, comments)
=======
//delete post
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
//update post
//comment on post
//get comment in bunch
//delete comment
