const User = require("../models/User");
const Journal = require("../models/Journal");
const Folder = require("../models/Folder");
const Comment = require("../models/Comment");
const Collaboration = require("../models/Collaboration");

// @desc    Follow a user
// @route   PUT /api/users/:id/follow
// @access  Private
const followUser = async (req, res) => {
  try {
    const targetUserId = req.params.id;
    const currentUserId = req.user._id;

    if (targetUserId.toString() === currentUserId.toString()) {
      return res.status(400).json({ message: "You cannot follow yourself." });
    }

    const targetUser = await User.findById(targetUserId);
    if (!targetUser) {
      return res.status(404).json({ message: "User not found." });
    }

    const currentUser = await User.findById(currentUserId);

    // Check if already following
    if (currentUser.following.includes(targetUserId)) {
      return res.status(400).json({ message: "You are already following this user." });
    }

    // Add target to current user's following list
    currentUser.following.push(targetUserId);
    await currentUser.save();

    // Add current user to target user's followers list
    targetUser.followers.push(currentUserId);
    await targetUser.save();

    res.json({ message: "Successfully followed user." });
  } catch (error) {
    console.error("Follow user error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// @desc    Unfollow a user
// @route   PUT /api/users/:id/unfollow
// @access  Private
const unfollowUser = async (req, res) => {
  try {
    const targetUserId = req.params.id;
    const currentUserId = req.user._id;

    const targetUser = await User.findById(targetUserId);
    if (!targetUser) {
      return res.status(404).json({ message: "User not found." });
    }

    const currentUser = await User.findById(currentUserId);

    // Check if not following
    if (!currentUser.following.includes(targetUserId)) {
      return res.status(400).json({ message: "You are not following this user." });
    }

    // Remove from following
    currentUser.following = currentUser.following.filter(
      (id) => id.toString() !== targetUserId.toString()
    );
    await currentUser.save();

    // Remove from followers
    targetUser.followers = targetUser.followers.filter(
      (id) => id.toString() !== currentUserId.toString()
    );
    await targetUser.save();

    res.json({ message: "Successfully unfollowed user." });
  } catch (error) {
    console.error("Unfollow user error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// @desc    Get user profile by username
// @route   GET /api/users/profile/:username
// @access  Private
const getUserProfile = async (req, res) => {
  try {
    const { username } = req.params;

    const user = await User.findOne({ username: username.toLowerCase() })
      .populate("followers", "fullName username avatar bio")
      .populate("following", "fullName username avatar bio");

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    // Count journals written by this user
    const journalCount = await Journal.countDocuments({ author: user._id });

    res.json({
      _id: user._id,
      fullName: user.fullName,
      username: user.username,
      avatar: user.avatar,
      bio: user.bio,
      followers: user.followers,
      following: user.following,
      followersCount: user.followers.length,
      followingCount: user.following.length,
      journalCount,
    });
  } catch (error) {
    console.error("Get user profile error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// @desc    Get top storytellers based on total explores/likes on their journals
// @route   GET /api/users/leaderboard/storytellers
// @access  Private
const getTopStorytellers = async (req, res) => {
  try {
    const topStorytellers = await Journal.aggregate([
      // Project author ID and exploresCount
      { $project: { author: 1, exploresCount: { $size: "$explores" } } },
      // Group by author, sum exploresCount
      { $group: { _id: "$author", totalExplores: { $sum: "$exploresCount" } } },
      // Sort by totalExplores descending
      { $sort: { totalExplores: -1 } },
      // Limit to top 10
      { $limit: 10 },
      // Join with User collection to get profiles
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
      // Project clean output fields
      {
        $project: {
          _id: 1,
          totalExplores: 1,
          fullName: "$user.fullName",
          username: "$user.username",
          avatar: "$user.avatar",
          bio: "$user.bio",
        },
      },
    ]);

    res.json(topStorytellers);
  } catch (error) {
    console.error("Get top storytellers error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// @desc    Update user profile (fullName, bio)
// @route   PUT /api/users/profile
// @access  Private
const updateUserProfile = async (req, res) => {
  try {
    const { fullName, bio, avatar } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    if (fullName !== undefined && fullName.trim() !== "") user.fullName = fullName;
    if (bio !== undefined) user.bio = bio;
    if (avatar !== undefined) user.avatar = avatar;

    const updatedUser = await user.save();

    res.json({
      _id: updatedUser._id,
      fullName: updatedUser.fullName,
      username: updatedUser.username,
      email: updatedUser.email,
      bio: updatedUser.bio,
      avatar: updatedUser.avatar,
    });
  } catch (error) {
    console.error("Update profile error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// @desc    Delete user profile and cascade delete all their data
// @route   DELETE /api/users/profile
// @access  Private
const deleteUserProfile = async (req, res) => {
  try {
    const userId = req.user._id;

    // 1. Find all folders owned by the user
    const ownedFolders = await Folder.find({ owner: userId });
    const ownedFolderIds = ownedFolders.map((f) => f._id);

    // 2. Find all journals owned by user or inside their folders
    const journalsToDelete = await Journal.find({
      $or: [{ author: userId }, { folder: { $in: ownedFolderIds } }],
    });
    const journalIds = journalsToDelete.map((j) => j._id);

    // 3. Delete comments:
    // - Comments written by the user
    // - Comments under any journals being deleted
    await Comment.deleteMany({
      $or: [{ author: userId }, { journal: { $in: journalIds } }],
    });

    // 4. Delete journals
    await Journal.deleteMany({
      $or: [{ author: userId }, { folder: { $in: ownedFolderIds } }],
    });

    // 5. Delete folders owned by the user
    await Folder.deleteMany({ owner: userId });

    // 6. Pull user from other folders' collaborators lists
    await Folder.updateMany(
      { collaborators: userId },
      { $pull: { collaborators: userId } }
    );

    // 7. Delete all collaboration invitations sent or received by the user
    await Collaboration.deleteMany({
      $or: [{ sender: userId }, { receiver: userId }],
    });

    // 8. Pull user from other users' followers and following lists
    await User.updateMany({ followers: userId }, { $pull: { followers: userId } });
    await User.updateMany({ following: userId }, { $pull: { following: userId } });

    // 9. Delete the user document itself
    await User.findByIdAndDelete(userId);

    res.json({ message: "User profile and all associated data deleted successfully." });
  } catch (error) {
    console.error("Delete user profile error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

module.exports = {
  followUser,
  unfollowUser,
  getUserProfile,
  getTopStorytellers,
  updateUserProfile,
  deleteUserProfile,
};
