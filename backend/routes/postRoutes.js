const express = require("express");
const router = express.Router();
const postController = require("../controllers/postController");

router.get("/feed", postController.getFeed);
router.post("/", postController.createPost);
router.get("/:id", postController.getPostById);
router.delete("/:id", postController.deletePost);
router.post("/:id/like", postController.toggleLike);
router.post("/:id/repost", postController.toggleRepost);
router.post("/:id/bookmark", postController.toggleBookmark);
router.post("/:id/reply", postController.addReply);

module.exports = router;
