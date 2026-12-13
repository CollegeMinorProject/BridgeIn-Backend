import { v2 as cloudinary, UploadApiResponse } from "cloudinary";
import fs from "fs";
import { randomUUID } from "node:crypto";
import getEnv from "../getEnv";

cloudinary.config({
  cloud_name: getEnv.CLOUDNAME,
  api_key: getEnv.CLOUDINARY_API_KEY,
  api_secret: getEnv.CLOUDINARY_SECRET,
});

export const uploadOnCloudinary = async (
  localFilePath: string,
): Promise<{ url: string; publicId: string } | null> => {
  try {
    if (!localFilePath) return null;
    const response: UploadApiResponse = await cloudinary.uploader.upload(
      localFilePath,
      {
        resource_type: "auto",
      },
    );
    return { url: response.secure_url, publicId: response.public_id };
  } catch (error: unknown) {
    if (fs.existsSync(localFilePath)) {
      fs.unlinkSync(localFilePath);
    }
    console.error("Cloudinary upload failed:", error);
    return null;
  }
};

export const deleteFromCloudinary = async (imageUrl: string): Promise<void> => {
  try {
    if (!imageUrl) return;

    // Extract the public ID from the Cloudinary URL (assuming root folder uploads)
    const urlParts = imageUrl.split("/");
    const fileWithExtension = urlParts[urlParts.length - 1];
    const publicId = fileWithExtension.split(".")[0];

    await cloudinary.uploader.destroy(publicId);
  } catch (error: unknown) {
    console.error("Cloudinary deletion failed:", error);
  }
};
