const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true },
    password: { type: String, default: "password123" },
    handle: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    bio: { type: String, default: "New on X." },
    avatar: { type: String, default: "U" },
    followers: [{ type: String }],
    following: [{ type: String }],
    onboarded: { type: Boolean, default: false }
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
