import mongoose from "mongoose";
import bcrypt from "bcrypt";
<<<<<<< HEAD
export const USER_ROLES = ["candidate", "recruiter", "employer", "admin"] as const;
=======
export const USER_ROLES = ["candidate", "recruiter", "admin"] as const;
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
export type UserRole = (typeof USER_ROLES)[number];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    avatar: { type: String, default: "" },
<<<<<<< HEAD
    refreshTokenHash: { type: String, default: "", select: false },
    headline: { type: String, trim: true },
    description: { type: String, trim: true },
    avatar_public_id: { type: String, trim: true },
    skills: { type: [{ type: String, trim: true }], default: [] },
=======
    refreshToken: { type: String, default: "" },
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
    role: {
      type: String,
      enum: USER_ROLES,
      default: "candidate",
      required: true,
    },
  },
  {
    timestamps: true,
  },
);
type UserDocument = mongoose.Document &
  mongoose.InferSchemaType<typeof userSchema>;

userSchema.pre("save", async function (this: UserDocument) {
  if (this.isModified("password")) {
    let hash = await bcrypt.hash(this.password, 10);
    this.password = hash;
  }
});

userSchema.methods.comparePassword = async function (
  //This adds a custom method to every user document.
  //Later, when a user tries to login, we can do: it will return true or false
  this: UserDocument,
  val: string,
) {
  return bcrypt.compare(val, this.password);
};

export type IUser = mongoose.Document &
  mongoose.InferSchemaType<typeof userSchema> & {
    comparePassword(val: string): Promise<boolean>;
  };

export const User = mongoose.model("User", userSchema); //"User" → Name of the model (MongoDB will create a collection called users)
//userSchema → The blueprint we created
