import { z } from "zod";
<<<<<<< HEAD
import { User } from "../../models/user.model";
=======
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
import { Follower } from "../../models/follow.model";
import { asyncHandler } from "../../utils/ErrorHandling.ts/asyncHandler";
import { ApiError } from "../../utils/ErrorHandling.ts/APIError";
import { ApiResponse } from "../../utils/ErrorHandling.ts/APIResponse";
<<<<<<< HEAD
import { Types } from "mongoose";
=======
// 1. Import your Redis configuration
import redisConfig from "../../config/redis.config";
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39

// FIX 1: Changed `required_error` to `message` based on your Zod version
const followerBodySchema = z.object({
  targetUserId: z
    .string({ message: "targetUserId is required" })
<<<<<<< HEAD
    .regex(/^[a-f0-9]{24}$/i, "Invalid target user ID").transform(id => id.toLowerCase()),
=======
    .min(1, "targetUserId cannot be empty"),
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
});

export const followUser = asyncHandler(async (req: any, res: any) => {
  // 1. Grab the ID string directly from req.user
  const followerId = req.user;

  // 2. Safety Check: If no user ID is found
  if (!followerId) {
    throw new ApiError(401, "Unauthorized: User token is missing or invalid");
  }

  // FIX 2: Changed validation.error.errors to validation.error.issues
  const validation = followerBodySchema.safeParse(req.body);
  if (!validation.success) {
    throw new ApiError(400, validation.error.issues[0].message);
  }
  const { targetUserId } = validation.data;

  if (followerId.toString() === targetUserId) {
    throw new ApiError(400, "You cannot follow yourself");
  }

<<<<<<< HEAD
  const pair = { followed_by: followerId, main_id: targetUserId };
  if (!await User.exists({ _id: targetUserId })) throw new ApiError(404, "User not found");
  let follow;
  try {
    follow = await Follower.create(pair);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === 11000) {
      throw new ApiError(409, "You are already following this user");
    }
    throw error;
  }

=======
  const existingFollow = await Follower.findOne({
    follower: followerId,
    channel: targetUserId,
  });
  if (existingFollow) {
    throw new ApiError(400, "You are already following this user");
  }

  const follow = await Follower.create({
    follower: followerId,
    channel: targetUserId,
  });

  // CACHE CLEARING: Delete the first page of cache so the UI shows the new follower instantly
  await redisConfig.del(`followers:${targetUserId}:page:1`);
  await redisConfig.del(`following:${followerId.toString()}:page:1`);
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39

  return res
    .status(201)
    .json(new ApiResponse(201, follow, "User followed successfully"));
});

export const unfollowUser = asyncHandler(async (req: any, res: any) => {
  // 1. Grab the ID string directly from req.user based on your middleware
  const followerId = req.user;

  if (!followerId) {
    throw new ApiError(401, "Unauthorized: User token is missing or invalid");
  }

  // FIX 3: Changed validation.error.errors to validation.error.issues
  const validation = followerBodySchema.safeParse(req.body);
  if (!validation.success) {
    throw new ApiError(400, validation.error.issues[0].message);
  }
  const { targetUserId } = validation.data;

  await Follower.findOneAndDelete({
<<<<<<< HEAD
    followed_by: followerId,
    main_id: targetUserId,
  });

=======
    follower: followerId,
    channel: targetUserId,
  });

  // CACHE CLEARING: Delete the old cache because the list just changed
  await redisConfig.del(`followers:${targetUserId}:page:1`);
  await redisConfig.del(`following:${followerId.toString()}:page:1`);
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39

  return res
    .status(200)
    .json(new ApiResponse(200, null, "User unfollowed successfully"));
});

<<<<<<< HEAD
function listConnections(mode: "followers" | "following") {
  return asyncHandler(async (req, res) => {
    const { userId } = req.params;
    if (typeof userId !== "string" || !Types.ObjectId.isValid(userId)) {
      throw new ApiError(400, "Invalid profile ID");
    }

    const page = Math.max(1, Math.min(100_000, Number.parseInt(String(req.query.page), 10) || 1));
    const limit = Math.max(1, Math.min(50, Number.parseInt(String(req.query.limit), 10) || 20));
    const skip = (page - 1) * limit;
    const followers = mode === "followers";
    const filter = followers ? { main_id: userId } : { followed_by: userId };
    const [connections, total] = await Promise.all([
      Follower.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit)
        .populate(followers ? "followed_by" : "main_id", "name avatar").lean(),
      Follower.countDocuments(filter),
    ]);

    res.json(new ApiResponse(200, {
      [mode]: connections,
      pagination: {
        page,
        limit,
        [followers ? "totalFollowers" : "totalFollowing"]: total,
        hasNextPage: skip + connections.length < total,
      },
    }));
  });
}

export const getFollowers = listConnections("followers");
export const getFollowing = listConnections("following");
=======
export const getFollowers = asyncHandler(async (req: any, res: any) => {
  const { userId } = req.params;

  // SCROLLING LOGIC (Pagination): Default to page 1, 20 followers per scroll
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const skip = (page - 1) * limit;

  // CACHE KEY GENERATION
  const cacheKey = `followers:${userId}:page:${page}`;

  // 1. Check Redis Memory First
  const cachedFollowers = await redisConfig.get(cacheKey);

  if (cachedFollowers) {
    // If it's in Redis, return it instantly! (Super fast)
    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          JSON.parse(cachedFollowers),
          "Followers retrieved from cache",
        ),
      );
  }

  // 2. If not in Redis, query MongoDB with Skip and Limit
  const followers = await Follower.find({ channel: userId })
    .populate("follower", "name email profilePic")
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: -1 }); // Show newest followers at the top

  // 3. Find out if there are more followers to load on the next scroll
  const totalFollowers = await Follower.countDocuments({ channel: userId });
  const hasNextPage = skip + followers.length < totalFollowers;

  const responseData = {
    followers,
    pagination: { page, limit, totalFollowers, hasNextPage },
  };

  // 4. Save to Redis Cache for 5 minutes (300 seconds) so the next request is instant
  await redisConfig.setex(cacheKey, 300, JSON.stringify(responseData));

  return res
    .status(200)
    .json(
      new ApiResponse(200, responseData, "Followers retrieved from database"),
    );
});

export const getFollowing = asyncHandler(async (req: any, res: any) => {
  const { userId } = req.params;

  // Same scrolling logic for the "Following" list
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const skip = (page - 1) * limit;

  const cacheKey = `following:${userId}:page:${page}`;

  const cachedFollowing = await redisConfig.get(cacheKey);
  if (cachedFollowing) {
    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          JSON.parse(cachedFollowing),
          "Following retrieved from cache",
        ),
      );
  }

  const following = await Follower.find({ follower: userId })
    .populate("channel", "name email profilePic")
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: -1 });

  const totalFollowing = await Follower.countDocuments({ follower: userId });
  const hasNextPage = skip + following.length < totalFollowing;

  const responseData = {
    following,
    pagination: { page, limit, totalFollowing, hasNextPage },
  };

  await redisConfig.setex(cacheKey, 300, JSON.stringify(responseData));

  return res
    .status(200)
    .json(
      new ApiResponse(200, responseData, "Following retrieved from database"),
    );
});
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
