<<<<<<< HEAD
import type { Types } from "mongoose";
import { User } from "../../models/user.model";
interface SaveUserDTO {
  _id?: Types.ObjectId;
  refreshTokenHash?: string;
=======
import { User } from "../../models/user.model";
interface SaveUserDTO {
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
  name: string;
  email: string;
  password: string;
}
<<<<<<< HEAD
export default async function saveUser(data: SaveUserDTO) {
  const user = await User.create(data);
=======
export default async function saveUser({ name, email, password }: SaveUserDTO) {
  const user = await User.create({
    name,
    email,
    password,
  });
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
  return user;
}
