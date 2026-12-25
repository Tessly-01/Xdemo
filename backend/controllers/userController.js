const mongoose = require("mongoose");
const User = require("../models/User");
const Notification = require("../models/Notification");
const { getRequester, escapeRegex } = require("./authController");

exports.listUsers = async (req, res) => {
  const users = await User.find().limit(10);
  res.json(users);
};

exports.completeOnboarding = async (req, res) => {
  try {
    const user = await getRequester(req);
    const { name, handle, bio } = req.body;
    if (!user) {
      if (!name || !handle) {
        return res.status(400).json({ error: "Name and handle are required." });
      }
      const cleanHandle = handle.startsWith("@") ? handle : "@" + handle;
      const newUser = await User.create({
        username: cleanHandle.replace(/^@/, "").toLowerCase(),
        handle: cleanHandle,
        name,
        bio: bio || "New on X.",
        avatar: name.charAt(0).toUpperCase(),
        onboarded: true
      });
      return res.status(201).json(newUser);
    }
    if (name) {
      user.name = name;
      user.avatar = name.charAt(0).toUpperCase();
    }
    if (bio !== undefined) user.bio = bio;
    user.onboarded = true;
    await user.save();
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateProfile = async (req, res) => {
  const user = await getRequester(req);
  if (!user) return res.status(404).json({ error: "User not found." });
  const { name, bio } = req.body;
  if (name) {
    user.name = name;
    user.avatar = name.charAt(0).toUpperCase();
  }
  if (bio !== undefined) user.bio = bio;
  await user.save();
  res.json(user);
};

exports.getByHandle = async (req, res) => {
  const raw = decodeURIComponent(req.params.handle);
  const cleanHandle = raw.startsWith("@") ? raw : "@" + raw;
  const user = await User.findOne({
    handle: new RegExp(`^${escapeRegex(cleanHandle)}$`, "i")
  });
  if (!user) return res.status(404).json({ error: "User not found." });
  res.json(user);
};

exports.toggleFollow = async (req, res) => {
  const idParam = decodeURIComponent(req.params.id);
  let target = null;
  if (mongoose.Types.ObjectId.isValid(idParam)) {
    target = await User.findById(idParam);
  }
  if (!target) {
    const cleanTarget = idParam.startsWith("@") ? idParam : "@" + idParam;
    target = await User.findOne({
      handle: new RegExp(`^${escapeRegex(cleanTarget)}$`, "i")
    });
  }
  if (!target) return res.status(404).json({ error: "User not found." });

  const requester = await getRequester(req);
  const actorHandle = requester ? requester.handle : "@student";

  const alreadyFollowing = target.followers.includes(actorHandle);
  if (alreadyFollowing) {
    target.followers = target.followers.filter((h) => h !== actorHandle);
    if (requester) {
      requester.following = requester.following.filter((h) => h !== target.handle);
      await requester.save();
    }
  } else {
    target.followers.push(actorHandle);
    if (requester && !requester.following.includes(target.handle)) {
      requester.following.push(target.handle);
      await requester.save();
    }
    await Notification.create({
      id: Date.now(),
      recipientHandle: target.handle,
      actorHandle,
      type: "follow",
      text: `${actorHandle} followed ${target.name}`
    });
  }
  await target.save();
  res.json(target);
};
