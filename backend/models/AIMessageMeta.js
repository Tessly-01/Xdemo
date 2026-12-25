const mongoose = require("mongoose");

const aiMessageMetaSchema = new mongoose.Schema(
  {
    postId: { type: Number, index: true },
    model: { type: String, required: true },
    tokens: { type: Number, default: 0 },
    latency: { type: Number, default: 0 }
  },
  { timestamps: true }
);

module.exports = mongoose.model("AIMessageMeta", aiMessageMetaSchema);
