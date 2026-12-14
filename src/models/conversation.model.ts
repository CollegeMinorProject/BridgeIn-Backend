import mongoose from "mongoose";
const { Schema } = mongoose;

const conversationSchema = new Schema(
  {
    participant1_id: {
      type: Schema.Types.ObjectId,
<<<<<<< HEAD
      ref: "User",
=======
      ref: "user",
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
      required: true,
      index: true,
    },
    participant2_id: {
      type: Schema.Types.ObjectId,
<<<<<<< HEAD
      ref: "User",
=======
      ref: "user",
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
      required: true,
      index: true,
    },
    last_message_text: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500,
    },
    last_message_at: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
<<<<<<< HEAD
    timestamps: { createdAt: true, updatedAt: false },
=======
    timestamps: true,
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
  },
);
conversationSchema.index(
  { participant1_id: 1, participant2_id: 1 },
  { unique: true },
);
type Conversation = mongoose.InferSchemaType<typeof conversationSchema>;

conversationSchema.pre(
  "validate",
  function (this: mongoose.HydratedDocument<Conversation>) {
    if (this.participant1_id && this.participant2_id) {
      const id1 = this.participant1_id.toString();
      const id2 = this.participant2_id.toString();

      if (id1 > id2) {
        const temp = this.participant1_id;
        this.participant1_id = this.participant2_id;
        this.participant2_id = temp;
      }
    }
  },
);

export default mongoose.model("Conversation", conversationSchema);
