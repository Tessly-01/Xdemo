const Post = require("../models/Post");
const Notification = require("../models/Notification");
const AIMessageMeta = require("../models/AIMessageMeta");
const { getRequester } = require("./authController");

function extractTagsAndMentions(text) {
  const hashtags = [...new Set(text.match(/#[A-Za-z0-9_]+/g) || [])];
  const mentions = [...new Set(text.match(/@[A-Za-z0-9_]+/g) || [])];
  return { hashtags, mentions };
}

exports.getFeed = async (req, res) => {
  const tab = (req.query.tab || "foryou").toLowerCase();
  const result = await Post.find({ parentPostId: null }).sort({ createdAt: -1 });

  if (tab === "following") {
    const requester = await getRequester(req);
    const followedHandles = requester ? requester.following : [];
    return res.json(result.filter((p) => followedHandles.includes(p.handle) || p.isMine));
  }
  res.json(result);
};

exports.getPostById = async (req, res) => {
  const post = await Post.findOne({ id: Number(req.params.id) });
  if (!post) return res.status(404).json({ error: "Post not found." });
  const aiMeta = await AIMessageMeta.find({ postId: post.id }).sort({ createdAt: -1 });
  res.json({ ...post.toObject(), aiMeta });
};

exports.createPost = async (req, res) => {
  const { author, handle, avatar, text, repostOf } = req.body;
  if (!text || !text.trim()) {
    return res.status(400).json({ error: "Post text is required." });
  }
  const cleanText = text.trim();
  const { hashtags, mentions } = extractTagsAndMentions(cleanText);
  const newPost = await Post.create({
    id: Date.now(),
    author: author || "Student",
    handle: handle || "@student",
    avatar: avatar || (author ? author.charAt(0).toUpperCase() : "S"),
    time: "Just now",
    text: cleanText,
    repostOf: repostOf ? Number(repostOf) : null,
    hashtags,
    mentions,
    isMine: true,
    replies: []
  });
  res.status(201).json(newPost);
};

exports.deletePost = async (req, res) => {
  const deleted = await Post.findOneAndDelete({ id: Number(req.params.id) });
  if (!deleted) return res.status(404).json({ error: "Post not found." });
  res.json({ deleted: true, id: Number(req.params.id) });
};

exports.toggleLike = async (req, res) => {
  const post = await Post.findOne({ id: Number(req.params.id) });
  if (!post) return res.status(404).json({ error: "Post not found." });
  post.liked = !post.liked;
  post.likes = Math.max(0, post.likes + (post.liked ? 1 : -1));
  if (post.liked) {
    await Notification.create({
      id: Date.now(),
      recipientHandle: post.handle,
      actorHandle: req.headers["x-user-handle"] || "@student",
      type: "like",
      text: `You liked ${post.author}'s post`
    });
  }
  await post.save();
  res.json(post);
};

exports.toggleRepost = async (req, res) => {
  const post = await Post.findOne({ id: Number(req.params.id) });
  if (!post) return res.status(404).json({ error: "Post not found." });
  post.reposted = !post.reposted;
  post.reposts = Math.max(0, post.reposts + (post.reposted ? 1 : -1));
  if (post.reposted) {
    await Notification.create({
      id: Date.now(),
      recipientHandle: post.handle,
      actorHandle: req.headers["x-user-handle"] || "@student",
      type: "repost",
      text: `You reposted ${post.author}'s post`
    });
  }
  await post.save();
  res.json(post);
};

exports.toggleBookmark = async (req, res) => {
  const post = await Post.findOne({ id: Number(req.params.id) });
  if (!post) return res.status(404).json({ error: "Post not found." });
  post.bookmarked = !post.bookmarked;
  post.bookmarks = Math.max(0, post.bookmarks + (post.bookmarked ? 1 : -1));
  await post.save();
  res.json(post);
};

exports.addReply = async (req, res) => {
  const post = await Post.findOne({ id: Number(req.params.id) });
  if (!post) return res.status(404).json({ error: "Post not found." });
  const { author, handle, avatar, text } = req.body;
  if (!text || !text.trim()) {
    return res.status(400).json({ error: "Reply text is required." });
  }
  const cleanText = text.trim();
  const replyId = Date.now();
  const actorHandle = handle || "@student";

  post.replies.push({
    id: replyId,
    author: author || "Student",
    handle: actorHandle,
    avatar: avatar || "S",
    time: "Just now",
    text: cleanText
  });
  await Post.create({
    id: replyId + 1,
    author: author || "Student",
    handle: actorHandle,
    avatar: avatar || "S",
    time: "Just now",
    text: cleanText,
    parentPostId: post.id,
    ...extractTagsAndMentions(cleanText),
    isMine: true
  });
  await Notification.create({
    id: Date.now() + 2,
    recipientHandle: post.handle,
    actorHandle,
    type: "reply",
    text: `You replied to ${post.author}'s post`
  });
  await post.save();
  res.status(201).json(post);
};
