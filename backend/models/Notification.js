const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true, unique: true },
    recipientHandle: { type: String, default: "@student" },
    actorHandle: { type: String, default: "@system" },
    type: {
      type: String,
      enum: ["like", "reply", "repost", "follow", "system"],
      default: "system"
    },
    text: { type: String, required: true },
    read: { type: Boolean, default: false }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Notification", notificationSchema);
