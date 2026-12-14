import { Follower } from "../../models/follow.model";

export const isfollowing = async (me: string, following: string) => {
  const exists = await Follower.exists({
<<<<<<< HEAD
    followed_by: me,
    main_id: following,
=======
    follower: me,
    channel: following,
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
  });
  return Boolean(exists);
};
export const unfollow = async (me: string, following: string) => {
  const result = await Follower.findOneAndDelete({
<<<<<<< HEAD
    followed_by: me,
    main_id: following,
=======
    follower: me,
    channel: following,
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
  });
  return Boolean(result);
};
export const follow = async (me: string, following: string) => {
  if (me === following) {
    throw new Error("You cannot follow yourself");
  }
  return await Follower.findOneAndUpdate(
<<<<<<< HEAD
    { followed_by: me, main_id: following },
    { followed_by: me, main_id: following },
=======
    { follower: me, channel: following },
    { follower: me, channel: following },
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
    { upsert: true, new: true },
  );
};
