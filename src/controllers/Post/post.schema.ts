import { z } from "zod";
export const createPostSchema = z.object({
<<<<<<< HEAD
  text: z.string().trim().max(300).min(1),
});
export const updatePostSchema = z.object({
  text: z.string()
    .min(1, "Post text cannot be empty")
    .max(300, "Post text cannot exceed 300 characters"), 
=======
  text: z.string().max(300).min(1),
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
});
