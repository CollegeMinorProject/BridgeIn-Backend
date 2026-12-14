import mongoose from "mongoose";

const { Schema } = mongoose;

const likeSchema = new Schema(
  {
<<<<<<< HEAD
    post_id: {
=======
    postid: {
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
      type: Schema.Types.ObjectId,
      ref: "Post",
      required: true,
      index: true,
    },
<<<<<<< HEAD
    liked_by: {
=======
    LikedBy: {
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
  },
  {
<<<<<<< HEAD
    timestamps: { createdAt: true, updatedAt: false },
  },
);

likeSchema.index({ post_id: 1, liked_by: 1 }, { unique: true });

const Like = mongoose.model("Like", likeSchema, "likes");
=======
    timestamps: true,
  },
);

likeSchema.index({ postid: 1, LikedBy: 1 }, { unique: true });

const Like = mongoose.model("like", likeSchema);
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39

export default Like;