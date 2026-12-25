const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");

router.get("/", userController.listUsers);
router.put("/onboarding", userController.completeOnboarding);
router.put("/profile", userController.updateProfile);
router.get("/:handle", userController.getByHandle);
router.post("/:id/follow", userController.toggleFollow);

module.exports = router;
