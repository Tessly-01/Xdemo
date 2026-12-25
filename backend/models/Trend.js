const mongoose = require("mongoose");

const trendSchema = new mongoose.Schema(
  {
    tag: { type: String, required: true, unique: true },
    category: { type: String, default: "Trending" },
    count: { type: String, default: "1K posts" }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Trend", trendSchema);
