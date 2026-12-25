const Post = require("../models/Post");
const Notification = require("../models/Notification");
const Trend = require("../models/Trend");

exports.search = async (req, res) => {
  const q = (req.query.q || "").toLowerCase().trim();
  const allPosts = await Post.find({ parentPostId: null }).sort({ createdAt: -1 });
  if (!q) return res.json(allPosts);

  const result = allPosts.filter(
    (p) =>
      p.text.toLowerCase().includes(q) ||
      p.author.toLowerCase().includes(q) ||
      p.handle.toLowerCase().includes(q) ||
      (p.hashtags || []).some((t) => t.toLowerCase().includes(q)) ||
      (p.mentions || []).some((m) => m.toLowerCase().includes(q))
  );
  res.json(result);
};

exports.getTrends = async (req, res) => {
  const items = await Trend.find().limit(10);
  res.json(items);
};

exports.getNotifications = async (req, res) => {
  const items = await Notification.find().sort({ createdAt: -1 }).limit(30);
  res.json(items);
};
