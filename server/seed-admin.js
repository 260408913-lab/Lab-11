import mongoose from "mongoose";
import bcrypt from "bcrypt";
import { User } from "./models/User.js";

const MONGODB_URI = process.env.MONGODB_URI;
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

if (!MONGODB_URI || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error("MONGODB_URI, ADMIN_EMAIL, and ADMIN_PASSWORD must be set.");
  process.exit(1);
}

async function seedAdmin() {
  await mongoose.connect(MONGODB_URI);
  const email = ADMIN_EMAIL.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);

  await User.findOneAndUpdate(
    { email },
    { $setOnInsert: { email, passwordHash, role: "admin" } },
    { upsert: true, new: true }
  );

  console.log("Admin seed completed.");
  await mongoose.disconnect();
}

seedAdmin().catch((err) => {
  console.error("Admin seed failed:", err);
  process.exit(1);
});