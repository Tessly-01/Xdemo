const mongoose = require("mongoose");
const User = require("../models/User");

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function getRequester(req) {
  const userId = req.headers["x-user-id"] || req.query.userId || (req.body && req.body.userId);
  const handle = req.headers["x-user-handle"] || req.query.handle || (req.body && req.body.handle);

  if (userId && mongoose.Types.ObjectId.isValid(userId)) {
    const byId = await User.findById(userId);
    if (byId) return byId;
  }
  if (handle) {
    const cleanHandle = handle.startsWith("@") ? handle : "@" + handle;
    const byHandle = await User.findOne({
      handle: new RegExp(`^${escapeRegex(cleanHandle)}$`, "i")
    });
    if (byHandle) return byHandle;
  }
  return null;
}

exports.getRequester = getRequester;
exports.escapeRegex = escapeRegex;

exports.signup = async (req, res) => {
  try {
    const { name, handle, bio, password, username } = req.body;
    if (!name || !handle) {
      return res.status(400).json({ error: "Name and handle are required." });
    }
    const cleanHandle = handle.startsWith("@") ? handle : "@" + handle;
    const existing = await User.findOne({
      handle: new RegExp(`^${escapeRegex(cleanHandle)}$`, "i")
    });
    if (existing) return res.json(existing);

    const newUser = await User.create({
      username: (username || cleanHandle.replace(/^@/, "")).toLowerCase(),
      password: password || "password123",
      handle: cleanHandle,
      name,
      bio: bio || "New on X.",
      avatar: name.charAt(0).toUpperCase(),
      followers: [],
      following: [],
      onboarded: false
    });
    res.status(201).json(newUser);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { handle, password } = req.body;
    if (!handle) {
      return res.status(400).json({ error: "Handle is required." });
    }
    const cleanHandle = handle.startsWith("@") ? handle : "@" + handle;
    let user = await User.findOne({
      handle: new RegExp(`^${escapeRegex(cleanHandle)}$`, "i")
    });
    if (!user) {
      const cleanName = cleanHandle.replace(/^@/, "");
      user = await User.create({
        username: cleanName.toLowerCase(),
        password: password || "password123",
        handle: cleanHandle,
        name: cleanName,
        bio: "Following sports, music, fashion, finance, and celebrities.",
        avatar: cleanName.charAt(0).toUpperCase(),
        followers: [],
        following: [],
        onboarded: false
      });
    }
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.me = async (req, res) => {
  const user = await getRequester(req);
  if (!user) {
    return res.status(401).json({ error: "User not identified." });
  }
  res.json(user);
};
