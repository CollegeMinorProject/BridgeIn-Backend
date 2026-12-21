import mongoose from "mongoose";
import getEnv from "../getEnv";
export async function connectToDB() {
  await mongoose.connect(getEnv.MONGO_URL);
  console.log("MongoDB connected");
}
