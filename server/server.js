import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import { User } from "./models/User.js";
import { Author } from "./models/Author.js";
import { Book } from "./models/Book.js";
import { signToken, requireAuth, requireRole } from "./middleware/auth.js";

const PORT = Number(process.env.PORT || 3000);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const MONGODB_URI = process.env.MONGODB_URI;

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  console.error("JWT_SECRET must be set and at least 16 characters long.");
  process.exit(1);
}

const app = express();
app.use(cors({ origin: CLIENT_ORIGIN }));
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.post("/api/auth/register", async (req, res, next) => {
  try {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!email || !password || password.length < 6) {
      return res.status(400).json({ error: "Valid email and password (min 6 chars) required" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ email, passwordHash, role: "user" });
    const token = signToken(user);

    return res.status(201).json({ token, user: user.toJSON() });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: "Email already registered" });
    }
    if (err?.name === "ValidationError") {
      return res.status(400).json({ error: err.message });
    }
    return next(err);
  }
});

app.post("/api/auth/login", async (req, res, next) => {
  try {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const user = await User.findOne({ email }).select("+passwordHash");
    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = signToken(user);
    return res.json({ token, user: user.toJSON() });
  } catch (err) {
    return next(err);
  }
});

app.get("/api/auth/me", requireAuth, (req, res) => {
  res.json({ user: req.user.toJSON() });
});

app.get("/api/authors", requireAuth, async (_req, res, next) => {
  try {
    const authors = await Author.find().sort({ name: 1 });
    res.json(authors);
  } catch (err) {
    next(err);
  }
});

app.post("/api/authors", requireAuth, async (req, res, next) => {
  try {
    const author = await Author.create({
      name: req.body?.name,
      country: req.body?.country,
    });
    res.status(201).json(author);
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: "Author already exists" });
    }
    if (err?.name === "ValidationError") {
      return res.status(400).json({ error: err.message });
    }
    next(err);
  }
});

app.get("/api/books", requireAuth, async (req, res, next) => {
  try {
    const filter = req.user.role === "admin" ? {} : { owner: req.user._id };
    if (req.query.genre) {
      filter.genre = String(req.query.genre).trim();
    }
    const books = await Book.find(filter)
      .populate("author", "name country")
      .populate("owner", "email role")
      .sort({ createdAt: -1 });
    res.json(books);
  } catch (err) {
    next(err);
  }
});

app.post("/api/books", requireAuth, async (req, res, next) => {
  try {
    const book = await Book.create({
      title: req.body?.title,
      author: req.body?.author,
      owner: req.user._id,
      genre: req.body?.genre,
      rating: req.body?.rating,
      tags: Array.isArray(req.body?.tags) ? req.body.tags : [],
    });
    const populated = await book.populate([
      { path: "author", select: "name country" },
      { path: "owner", select: "email role" },
    ]);
    res.status(201).json(populated);
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: "Duplicate book for this owner" });
    }
    if (err?.name === "ValidationError" || err?.name === "CastError") {
      return res.status(400).json({ error: err.message });
    }
    next(err);
  }
});

app.delete("/api/books/:id", requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid book id" });
    }

    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }

    const isOwner = book.owner.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "admin";
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ error: "Forbidden" });
    }

    await book.deleteOne();
    return res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    return next(err);
  }
});

app.get("/api/admin/summary", requireAuth, requireRole("admin"), async (_req, res, next) => {
  try {
    const [usersCount, authorsCount, booksCount] = await Promise.all([
      User.countDocuments(),
      Author.countDocuments(),
      Book.countDocuments(),
    ]);
    res.json({ usersCount, authorsCount, booksCount });
  } catch (err) {
    next(err);
  }
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

async function start() {
  await mongoose.connect(MONGODB_URI);
  app.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});