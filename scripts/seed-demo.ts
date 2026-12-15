import "dotenv/config";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import { JobPost } from "../src/models/jobPost.model";
import { Post } from "../src/models/post.model";
import { User, type UserRole } from "../src/models/user.model";
import { demoSeedId } from "../src/utils/demoSeedId";

const password = "1";
const postsPerAccount = 10;
const groups = [
  { prefix: "user", role: "candidate", count: 50, jobsPerAccount: 0 },
  { prefix: "recruiter", role: "recruiter", count: 10, jobsPerAccount: 5 },
  { prefix: "admin", role: "admin", count: 1, jobsPerAccount: 5 },
] as const;

async function seedAccount(username: string, name: string, role: UserRole) {
  const email = `${username}@bridgein.local`;
  const userId = demoSeedId(`user:${username}`);
  const existing = await User.findOne({ $or: [{ _id: userId }, { email }] }).select("email password");

  if (existing) {
    if (!existing._id.equals(userId) || existing.email !== email) {
      throw new Error(`Demo account conflicts with an existing user: ${email}`);
    }
    if (!await bcrypt.compare(password, existing.password)) {
      existing.password = password;
      existing.refreshTokenHash = "";
      await existing.save();
    }
  } else {
    // Use the User model so its save hook hashes the password with bcrypt.
    await User.create({ _id: userId, name, email, password, role });
  }

  return userId;
}

async function seedDemo() {
  const mongoUrl = process.env.MONGO_URL;
  if (!mongoUrl) throw new Error("Set MONGO_URL in the Server .env before seeding demo data.");

  await mongoose.connect(mongoUrl);
  await User.init();
  const now = new Date();
  const posts = [];
  const englishTeacherId = await seedAccount("englishteacher", "English Teacher", "recruiter");
  const javaTeacherId = await seedAccount("javateacher", "Java Teacher", "recruiter");
  const jobs = [{
    updateOne: {
      filter: { _id: demoSeedId("job:english-teacher") },
      update: { $setOnInsert: {
        posted_by: englishTeacherId,
        title: "English Teacher",
        company_name: "BridgeIn Demo",
        location: "Remote",
        job_type: "full-time" as const,
        description: "Teach English language and literature, plan lessons, and give students feedback on reading, writing, and speaking.",
        requirements: "Bachelor's degree in English, education, or a related field. Experience teaching English and assessing student work.",
        skills_required: ["English instruction", "Lesson planning", "Student assessment"],
        isOpen: true,
        createdAt: now,
        updatedAt: now,
      } },
      upsert: true,
      timestamps: false,
    },
  }, {
    updateOne: {
      filter: { _id: demoSeedId("job:java-professor") },
      update: { $setOnInsert: {
        posted_by: javaTeacherId,
        title: "Java Professor",
        company_name: "BridgeIn Demo",
        location: "Remote",
        job_type: "full-time" as const,
        description: "Teach university-level Java programming, lead labs on object-oriented design and data structures, and mentor students on software projects.",
        requirements: "Master's degree in computer science or a related field, experience teaching programming, and proficiency in Java.",
        skills_required: ["Java", "Object-oriented programming", "Data structures", "Teaching"],
        isOpen: true,
        createdAt: now,
        updatedAt: now,
      } },
      upsert: true,
      timestamps: false,
    },
  }];
  let accounts = 2;

  for (const { prefix, role, count, jobsPerAccount } of groups) {
    for (let index = 1; index <= count; index++) {
      const name = `${prefix}${index}`;
      const userId = await seedAccount(name, name, role);
      accounts++;

      for (let number = 1; number <= postsPerAccount; number++) {
        const text = `post${prefix}${(index - 1) * postsPerAccount + number}`;
        const id = demoSeedId(`post:${text}`);
        posts.push({ updateOne: {
          filter: { _id: id },
          update: { $setOnInsert: { belong_to: userId, text, createdAt: now, updatedAt: now } },
          upsert: true,
          timestamps: false,
        } });
      }

      for (let number = 1; number <= jobsPerAccount; number++) {
        const title = `jobpost${prefix}${(index - 1) * jobsPerAccount + number}`;
        const id = demoSeedId(`job:${title}`);
        jobs.push({ updateOne: {
          filter: { _id: id },
          update: { $setOnInsert: {
            posted_by: userId,
            title,
            company_name: "BridgeIn Demo",
            location: "Remote",
            job_type: "full-time" as const,
            description: `Demo opening posted by ${name}.`,
            requirements: "Experience building web applications.",
            skills_required: ["JavaScript", "React"],
            isOpen: true,
            createdAt: now,
            updatedAt: now,
          } },
          upsert: true,
          timestamps: false,
        } });
      }
    }
  }

  await Post.bulkWrite(posts, { ordered: false });
  await JobPost.bulkWrite(jobs, { ordered: false });
  console.log(`Demo data ready: ${accounts} accounts, ${posts.length} posts, and ${jobs.length} job posts.`);
  console.log("Sign in with <username>@bridgein.local and the seeded password.");
}

void seedDemo()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "Could not seed demo data.");
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
