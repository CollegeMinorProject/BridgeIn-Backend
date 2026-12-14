import mongoose from "mongoose"
const { Schema } = mongoose;

const messageSchema = new Schema(
  {
    conversation_id: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      index: true,
    },
    sender_id: {
      type: Schema.Types.ObjectId,
<<<<<<< HEAD
      ref: "User",
=======
      ref: "user", // Matches your 'user' entity name
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
      required: true,
      index: true,
    },
    text: {
      type: String,
      trim: true,
      // Explicitly define the 'this' context and the boolean return type
<<<<<<< HEAD
      required: function (this: { attachment_url?: string | null }): boolean {
        return !this.attachment_url;
      },
    },
    attachment_url: {
=======
      required: function (this: { attachmentUrl?: string | null }): boolean {
        return !this.attachmentUrl;
      },
    },
    attachmentUrl: {
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
      type: String,
      trim: true,
      default: null,
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true, // Useful for counting unread messages quickly
    },
  },
  {
<<<<<<< HEAD
    timestamps: { createdAt: true, updatedAt: false },
=======
    timestamps: true,
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
  }
);

messageSchema.index({ conversation_id: 1, createdAt: -1 });
<<<<<<< HEAD
messageSchema.index({ conversation_id: 1, _id: -1 });

messageSchema.post("save", async function (doc) {
  const preview = doc.text || "📎 Attachment";
  await mongoose.model("Conversation").updateOne(
    { _id: doc.conversation_id, last_message_at: { $lte: doc.createdAt } },
    { $set: { last_message_text: preview.slice(0, 500), last_message_at: doc.createdAt } },
  );
});

export default mongoose.model("Message", messageSchema);
=======
interface MessageDocument {
  conversation_id: mongoose.Types.ObjectId;
  text?: string;
  createdAt: Date;
}

type PostSaveNext = (error?: Error) => void;

messageSchema.post("save", async function (doc: MessageDocument, next: PostSaveNext) {
  try {
    const Conversation = mongoose.model("Conversation");
    const previewText = doc.text ? doc.text : "📎 Attachment";

    await Conversation.findByIdAndUpdate(doc.conversation_id, {
      last_message_text: previewText.slice(0, 500),
      last_message_at: doc.createdAt,
    });
    next();
  } catch (error) {
    next(error instanceof Error ? error : new Error(String(error)));
  }
});

export default mongoose.model("Message", messageSchema);
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
