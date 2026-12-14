import mongoose from "mongoose";

export const NOTIFICATION_TYPES = [
  "like",
  "comment",
  "follow",
  "job_status",
  "interview_invite",
<<<<<<< HEAD
  "direct_message",
=======
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

<<<<<<< HEAD
export const NOTIFICATION_REFERENCES = ["Post", "JobApplication", "InterviewSession", "Conversation"] as const;
export type NotificationReference = (typeof NOTIFICATION_REFERENCES)[number];

=======
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
const notificationSchema = new mongoose.Schema(
  {
    recipient_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    sender_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      required: true,
    },
<<<<<<< HEAD
    reference_type: { type: String, enum: NOTIFICATION_REFERENCES },
    reference_id: { type: mongoose.Schema.Types.ObjectId, refPath: "reference_type" },
=======
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
    isRead: {
      type: Boolean,
      default: false,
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

export type NotificationDocument = mongoose.Document &
  mongoose.InferSchemaType<typeof notificationSchema>;
export type INotification = mongoose.InferSchemaType<typeof notificationSchema>;
export const Notification = mongoose.model("Notification", notificationSchema);
<<<<<<< HEAD

export async function unreadNotificationCounts(recipientId: string | mongoose.Types.ObjectId) {
  const unread = { recipient_id: recipientId, isRead: false };
  const [total, jobs] = await Promise.all([
    Notification.countDocuments(unread),
    Notification.countDocuments({ ...unread, type: { $in: ["job_status", "interview_invite"] } }),
  ]);
  return { total, jobs };
}
=======
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
