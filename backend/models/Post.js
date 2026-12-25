const mongoose = require("mongoose");

const replySchema = new mongoose.Schema({
  id: { type: Number, required: true },
  author: { type: String, required: true },
  handle: { type: String, required: true },
  avatar: { type: String, required: true },
  time: { type: String, default: "Just now" },
  text: { type: String, required: true }
});

const postSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true, unique: true },
    author: { type: String, required: true },
    handle: { type: String, required: true },
    avatar: { type: String, required: true },
    time: { type: String, default: "Just now" },
    text: { type: String, required: true },
    parentPostId: { type: Number, default: null },
    repostOf: { type: Number, default: null },
    likes: { type: Number, default: 0 },
    liked: { type: Boolean, default: false },
    reposts: { type: Number, default: 0 },
    reposted: { type: Boolean, default: false },
    bookmarks: { type: Number, default: 0 },
    bookmarked: { type: Boolean, default: false },
    hashtags: [{ type: String }],
    mentions: [{ type: String }],
    isMine: { type: Boolean, default: false },
    replies: [replySchema]
  },
  { timestamps: true }
);

module.exports = mongoose.model("Post", postSchema);
