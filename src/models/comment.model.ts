import mongoose from "mongoose";

const commentSchema = new mongoose.Schema(
  {
    commenter_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
<<<<<<< HEAD
    post_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Post",
=======
    postid: {
      type: String,
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
      required: true,
    },
    text: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

<<<<<<< HEAD
commentSchema.index({ post_id: 1, createdAt: -1, _id: -1 });

=======
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
export type CommentDocument = mongoose.Document &
  mongoose.InferSchemaType<typeof commentSchema>;
export type IComment = mongoose.InferSchemaType<typeof commentSchema>;
export const Comment = mongoose.model("Comment", commentSchema);
