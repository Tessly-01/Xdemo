const express = require("express");
const router = express.Router();
const exploreController = require("../controllers/exploreController");

router.get("/search", exploreController.search);
router.get("/trends", exploreController.getTrends);
router.get("/notifications", exploreController.getNotifications);

module.exports = router;
