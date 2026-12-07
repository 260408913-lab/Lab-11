import mongoose from "mongoose";
import { applyJsonTransform } from "./User.js";

const authorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    country: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

applyJsonTransform(authorSchema);

export const Author = mongoose.model("Author", authorSchema);