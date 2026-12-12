import {
  Notification,
  NotificationType,
  NotificationReference,
} from "../../models/notification.model";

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
