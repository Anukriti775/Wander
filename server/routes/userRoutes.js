const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const {
  followUser,
  unfollowUser,
  getUserProfile,
  getTopStorytellers,
  updateUserProfile,
  deleteUserProfile,
} = require("../controllers/userController");

// All routes require authentication
router.use(protect);

router.put("/profile", updateUserProfile);
router.delete("/profile", deleteUserProfile);
router.get("/leaderboard/storytellers", getTopStorytellers);
router.get("/profile/:username", getUserProfile);
router.put("/:id/follow", followUser);
router.put("/:id/unfollow", unfollowUser);

module.exports = router;
