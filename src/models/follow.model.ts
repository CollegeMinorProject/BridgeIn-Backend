import mongoose from "mongoose";
const followerSchema = new mongoose.Schema(
  {
<<<<<<< HEAD
    main_id: {
=======
    channel: {
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
<<<<<<< HEAD
    followed_by: {
=======
    follower: {
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
<<<<<<< HEAD
    timestamps: { createdAt: true, updatedAt: false },
  },
);
followerSchema.path("followed_by").validate(function (value) {
  return !this.main_id || String(value) !== String(this.main_id);
}, "A user cannot follow themselves");
followerSchema.index({ main_id: 1, followed_by: 1 }, { unique: true });
=======
    timestamps: true,
  },
);
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
export type FollowerDocument = mongoose.Document &
  mongoose.InferSchemaType<typeof followerSchema>;
export type IFollower = mongoose.InferSchemaType<typeof followerSchema>;
export const Follower = mongoose.model("Follower", followerSchema);
