import {
  Notification,
  NotificationType,
<<<<<<< HEAD
  NotificationReference,
} from "../../models/notification.model";
import like from "../../models/like.model";
import { Comment } from "../../models/comment.model";
import { deleteFromCloudinary } from "../../utils/cloudinary";

export type ForCreateNotification = {
  notificationId?: string;
  recipient_id: string;
  sender_id: string;
  type: NotificationType;
  reference_type?: NotificationReference;
  reference_id?: string;
};

export const createNotification = async (data: ForCreateNotification) => {
  if (data.recipient_id === data.sender_id) return null;
  const { notificationId, ...fields } = data;
  if (!notificationId) return Notification.create(fields);
  return Notification.findOneAndUpdate(
    { _id: notificationId },
    { $setOnInsert: { ...fields, createdAt: new Date() } },
    { upsert: true, new: true, runValidators: true, timestamps: false },
  );
};

export const processPostDeletionCleanup = async (data: { postId: string; imageUrl?: string }) => {
  const { postId, imageUrl } = data;

  try {
    // 1. Delete associated comments and likes concurrently
    await Promise.all([
      like.deleteMany({ postid: postId }),
      Comment.deleteMany({ postid: postId }),
    ]);

    // 2. Remove the image from Cloudinary if the post had one
    if (imageUrl) {
      await deleteFromCloudinary(imageUrl);
    }
  } catch (error) {
    console.error("Error in post deletion cleanup job:", error);
    throw error; // Throwing the error tells BullMQ the job failed so it can retry or log it
  }
};

export const processPostUpdateCleanup = async (data: { oldImageUrl: string }) => {
  try {
    // If a user updates a post with a new image, delete the old one in the background
    if (data.oldImageUrl) {
      await deleteFromCloudinary(data.oldImageUrl);
    }
  } catch (error) {
    console.error("Error in post update cleanup job:", error);
    throw error;
  }
};
=======
} from "../../models/notification.model";

export type ForCreateNotification = {
  recipient_id: string;
  sender_id: string;
  type: NotificationType;
};

export const createNotification = async (data: ForCreateNotification) => {
  try {
    if (data.recipient_id === data.sender_id) {
      return null;
    }
    const notification = new Notification({
      recipient_id: data.recipient_id,
      sender_id: data.sender_id,
      type: data.type,
    });
    const savedNotification = await notification.save();
    return savedNotification;
  } catch (error) {
    console.error("Error creating notification:", error);
    throw new Error("Failed to create notification");
  }
};
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
