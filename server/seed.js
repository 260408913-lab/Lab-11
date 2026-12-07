import mongoose from "mongoose";
import bcrypt from "bcrypt";
import { User } from "./models/User.js";
import { Author } from "./models/Author.js";
import { Book } from "./models/Book.js";

const MONGODB_URI = process.env.MONGODB_URI;
const SEED_PASSWORD = process.env.SEED_PASSWORD;

if (!MONGODB_URI || !SEED_PASSWORD) {
  console.error("MONGODB_URI and SEED_PASSWORD must be set.");
  process.exit(1);
}

async function seed() {
  await mongoose.connect(MONGODB_URI);

  const usersData = [
    { email: "alice@example.com", role: "user" },
    { email: "bob@example.com", role: "user" },
  ];

  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 10);
  const usersByEmail = {};

  for (const u of usersData) {
    const user = await User.findOneAndUpdate(
      { email: u.email },
      { $setOnInsert: { email: u.email, passwordHash, role: u.role } },
      { upsert: true, new: true }
    );
    usersByEmail[u.email] = user;
  }

  const authorsData = [
    { name: "Ursula K. Le Guin", country: "United States" },
    { name: "Octavia E. Butler", country: "United States" },
    { name: "Naguib Mahfouz", country: "Egypt" },
  ];

  const authorsByName = {};
  for (const a of authorsData) {
    const author = await Author.findOneAndUpdate(
      { name: a.name },
      { $setOnInsert: a },
      { upsert: true, new: true }
    );
    authorsByName[a.name] = author;
  }

  const booksData = [
    {
      title: "The Left Hand of Darkness",
      author: authorsByName["Ursula K. Le Guin"]._id,
      owner: usersByEmail["alice@example.com"]._id,
      genre: "Sci-Fi",
      rating: 5,
      tags: ["classic", "favorite"],
    },
    {
      title: "Kindred",
      author: authorsByName["Octavia E. Butler"]._id,
      owner: usersByEmail["alice@example.com"]._id,
      genre: "Speculative",
      rating: 5,
      tags: ["time-travel"],
    },
    {
      title: "Palace Walk",
      author: authorsByName["Naguib Mahfouz"]._id,
      owner: usersByEmail["bob@example.com"]._id,
      genre: "Literary Fiction",
      rating: 4,
      tags: ["cairo", "trilogy"],
    },
  ];

  for (const b of booksData) {
    await Book.findOneAndUpdate(
      { owner: b.owner, title: b.title, author: b.author },
      { $setOnInsert: b },
      { upsert: true, new: true }
    );
  }

  console.log("Seed completed.");
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});