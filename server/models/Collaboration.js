const mongoose = require("mongoose");

const collaborationSchema = new mongoose.Schema(
  {
    folder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Folder",
      required: [true, "Collaboration invite must be linked to a folder"],
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Sender of collaboration invite is required"],
    },
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Invitee (receiver) is required"],
    },
    status: {
      type: String,
      enum: {
        values: ["pending", "accepted", "rejected"],
        message: "Status must be pending, accepted, or rejected",
      },
      default: "pending",
    },
  },
  { timestamps: true }
);

// Compounding index to prevent duplicate invitations for the same user-folder pair
collaborationSchema.index({ folder: 1, receiver: 1 }, { unique: true });

module.exports = mongoose.model("Collaboration", collaborationSchema);
