import mongoose, { QueryFilter, Types } from "mongoose";
<<<<<<< HEAD
import { User } from "../models/user.model";
=======
import { User, IUser } from "../models/user.model";
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
import { ApiError } from "../utils/ErrorHandling.ts/APIError";
import { Post } from "../models/post.model";
import Like from "../models/like.model";
import { Comment } from "../models/comment.model";
import { Follower } from "../models/follow.model";
import { JobPost, IJobPost } from "../models/jobPost.model";
import { JobApplication } from "../models/jobApplication.model";
<<<<<<< HEAD
export const getProfileDataService = async (id: string, viewerId?: string) => {
=======
export const getProfileDataService = async (id: string) => {
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
  const [userStats] = await User.aggregate([
    {
      $match: { _id: new mongoose.Types.ObjectId(id) },
    },
    {
      $lookup: {
        from: "followers",
        localField: "_id",
<<<<<<< HEAD
        foreignField: "main_id",
=======
        foreignField: "channel",
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
        as: "followers",
      },
    },
    {
      $lookup: {
        from: "followers",
        localField: "_id",
<<<<<<< HEAD
        foreignField: "followed_by",
=======
        foreignField: "follower",
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
        as: "following",
      },
    },
    {
      $lookup: {
        from: "posts",
        localField: "_id",
<<<<<<< HEAD
        foreignField: "belong_to",
=======
        foreignField: "owner",
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
        as: "posts",
      },
    },
    {
      $addFields: {
        followersCount: { $size: "$followers" },
        followingCount: { $size: "$following" },
        postsCount: { $size: "$posts" },
        isFollowing: {
          $cond: {
            if: {
<<<<<<< HEAD
              $in: [viewerId ? new mongoose.Types.ObjectId(viewerId) : null, "$followers.followed_by"],
=======
              $in: [new mongoose.Types.ObjectId(id), "$followers.follower"],
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
            },
            then: true,
            else: false,
          },
        },
      },
    },
    {
      $project: {
        password: 0,
        refreshToken: 0,
<<<<<<< HEAD
        refreshTokenHash: 0,
=======
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
        followers: 0,
        following: 0,
        posts: 0,
      },
    },
  ]);
  if (!userStats) {
    throw new ApiError(400, "Invalid Request");
  }
  return userStats;
};
<<<<<<< HEAD
async function getPostStats(postIds: Types.ObjectId[], viewerId: Types.ObjectId) {
  const [likeCounts, commentCounts, myLikes] = await Promise.all([
    Like.aggregate([
      { $match: { post_id: { $in: postIds } } },
      { $group: { _id: "$post_id", count: { $sum: 1 } } },
    ]),
    Comment.aggregate([
      { $match: { post_id: { $in: postIds } } },
      { $group: { _id: "$post_id", count: { $sum: 1 } } },
    ]),
    Like.find({ post_id: { $in: postIds }, liked_by: viewerId })
      .select("post_id")
      .lean(),
  ]);

  const likeMap = new Map(likeCounts.map((l) => [String(l._id), l.count]));
  const commentMap = new Map(
    commentCounts.map((c) => [String(c._id), c.count]),
  );
  const likedSet = new Set(myLikes.map((l) => String(l.post_id)));
  return (postId: Types.ObjectId) => ({
    likesCount: likeMap.get(String(postId)) ?? 0,
    commentsCount: commentMap.get(String(postId)) ?? 0,
    isLikedByMe: likedSet.has(String(postId)),
  });
}

=======
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
export const getUserPostService = async (
  id: string,
  limit: number,
  page: number,
<<<<<<< HEAD
  viewerId: string,
) => {
  const skip = (page - 1) * limit;
  const userId = new Types.ObjectId(id);
  const [data, totalCount] = await Promise.all([
    Post.find({ belong_to: userId })
      .select("_id image text createdAt")
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit).lean(),
    Post.countDocuments({ belong_to: userId }),
  ]);

  const stats = await getPostStats(data.map(post => post._id), new Types.ObjectId(viewerId));
  return {
    posts: data.map(post => ({ ...post, ...stats(post._id) })),
=======
) => {
  const skip = (page - 1) * limit;
  const userId = new mongoose.Types.ObjectId(id);
  const [data, totalCount] = await Promise.all([
    Post.find({ belong_to: userId })
      .select("_id image")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Post.countDocuments({ belong_to: userId }),
  ]);

  return {
    posts: data,
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
    totalCount,
    totalPages: Math.ceil(totalCount / limit),
    currentPage: page,
  };
};
<<<<<<< HEAD

export async function getSinglePost(postId: string, viewerId: string) {
  const post = await Post.findById(postId)
    .select("text image createdAt belong_to").lean();
  if (!post) throw new ApiError(404, "Post not found");
  const [author, stats] = await Promise.all([
    User.findById(post.belong_to).select("name avatar").lean(),
    getPostStats([post._id], new Types.ObjectId(viewerId)),
  ]);
  return { ...post, author, ...stats(post._id) };
}
function followedUserIds(userId: Types.ObjectId) {
  return Follower.distinct("main_id", { followed_by: userId });
}

=======
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
export const getUserFeedService = async (
  id: string,
  limit: number,
  page: number,
) => {
  const userId = new Types.ObjectId(id);
  const safeLimit = Math.min(Math.max(Math.floor(limit) || 10, 1), 50);
  const safePage = Math.max(Math.floor(page) || 1, 1);
  const skip = (safePage - 1) * safeLimit;

<<<<<<< HEAD
  const followingIds = await followedUserIds(userId);
  const filter = { belong_to: { $in: followingIds, $ne: userId } };
=======
  // 1. Users this person follows (main_id = followed user, followed_by = follower)
  const followingIds = (await Follower.find({ followed_by: userId }).distinct(
    "main_id",
  )) as Types.ObjectId[];
  // 2. Feed = followed users' posts + own posts
  const filter = { belong_to: { $in: [...followingIds, userId] } };
  // 3. Page of posts and the total count
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
  const [posts, total] = await Promise.all([
    Post.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(safeLimit)
      .populate("belong_to", "name avatar headline")
      .lean(),
    Post.countDocuments(filter),
  ]);

<<<<<<< HEAD
  const stats = await getPostStats(posts.map(post => post._id), userId);
  const feed = posts.map(({ belong_to, ...post }) => ({
    ...post,
    author: belong_to,
    ...stats(post._id),
  }));
=======
  // 4. Batch the like/comment data for this page (no N+1 queries)
  const postIds = posts.map((p) => p._id);
  const [likeCounts, commentCounts, myLikes] = await Promise.all([
    Like.aggregate([
      { $match: { postid: { $in: postIds } } },
      { $group: { _id: "$postid", count: { $sum: 1 } } },
    ]),
    Comment.aggregate([
      { $match: { postid: { $in: postIds } } },
      { $group: { _id: "$postid", count: { $sum: 1 } } },
    ]),
    Like.find({ post_id: { $in: postIds }, liked_by: userId })
      .select("postid")
      .lean(),
  ]);

  const likeMap = new Map(likeCounts.map((l) => [String(l._id), l.count]));
  const commentMap = new Map(
    commentCounts.map((c) => [String(c._id), c.count]),
  );
  const likedSet = new Set(myLikes.map((l) => String(l.postid)));
  // 5. Shape the response
  const feed = posts.map((post: any) => {
    const { belong_to, ...rest } = post;
    return {
      ...rest,
      author: belong_to,
      likesCount: likeMap.get(String(post._id)) ?? 0,
      commentsCount: commentMap.get(String(post._id)) ?? 0,
      isLikedByMe: likedSet.has(String(post._id)),
    };
  });
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
  return {
    posts: feed,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
      hasNextPage: skip + feed.length < total,
    },
  };
};
export const getJobFeedService = async (
  id: string,
  limit: number,
  page: number,
) => {
  const userId = new Types.ObjectId(id);
  const safeLimit = Math.min(Math.max(Math.floor(limit) || 10, 1), 50);
  const safePage = Math.max(Math.floor(page) || 1, 1);
  const skip = (safePage - 1) * safeLimit;

<<<<<<< HEAD
  const followingIds = await followedUserIds(userId);
  const filter: QueryFilter<IJobPost> = {
    isOpen: true,
    posted_by: { $in: followingIds, $ne: userId },
=======
  // open jobs posted by other people
  const filter: QueryFilter<IJobPost> = {
    isOpen: true,
    employer_id: { $ne: userId },
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
  };

  const [jobs, total] = await Promise.all([
    JobPost.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(safeLimit)
<<<<<<< HEAD
      .populate("posted_by", "name avatar headline")
=======
      .populate("employer_id", "name avatar headline")
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
      .lean(),
    JobPost.countDocuments(filter),
  ]);
  // which jobs on this page has the user already applied to? (one query, no N+1)
  const applied = await JobApplication.find({
    candidate_id: userId,
    job_post_id: { $in: jobs.map((j) => j._id) },
  })
    .select("job_post_id")
    .lean();
  const appliedSet = new Set(applied.map((a) => String(a.job_post_id)));

<<<<<<< HEAD
  const feed = jobs.map(({ posted_by, ...job }) => ({
    ...job,
    employer: posted_by,
    hasApplied: appliedSet.has(String(job._id)),
  }));
=======
  const feed = jobs.map((job: any) => {
    const { employer_id, ...rest } = job;
    return {
      ...rest,
      employer: employer_id,
      hasApplied: appliedSet.has(String(job._id)),
    };
  });
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
  return {
    jobs: feed,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
      hasNextPage: skip + feed.length < total,
    },
  };
};
<<<<<<< HEAD
=======

export const getUserSearchFeedService = async (
  search: string,
  limit: number,
  page: number,
) => {
  const safeLimit = Math.min(Math.max(Math.floor(limit) || 10, 1), 50);
  const safePage = Math.max(Math.floor(page) || 1, 1);
  const skip = (safePage - 1) * safeLimit;

  const term = String(search ?? "")
    .trim()
    .slice(0, 50);

  if (term.length < 2) {
    return {
      users: [],
      pagination: {
        page: safePage,
        limit: safeLimit,
        total: 0,
        totalPages: 0,
        hasNextPage: false,
      },
    };
  }

  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const filter: QueryFilter<IUser> = {
    $or: [
      { name: new RegExp(escaped, "i") }, // "swap" finds "Swapneel Das"
      { email: new RegExp(`^${escaped}`, "i") }, // starts-with, can use the email index
    ],
  };

  const [users, total] = await Promise.all([
    User.find(filter)
      .select("name avatar headline role") // email is searchable but never returned
      .sort({ name: 1, _id: 1 })
      .skip(skip)
      .limit(safeLimit)
      .lean(),
    User.countDocuments(filter),
  ]);

  return {
    users,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
      hasNextPage: skip + users.length < total,
    },
  };
};
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
