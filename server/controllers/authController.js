const crypto = require("crypto");
const User = require("../models/User");
const generateToken = require("../utils/generateToken");
const sendEmail = require("../utils/sendEmail");

// @desc    Register a new user
// @route   POST /api/auth/signup
// @access  Public
const signup = async (req, res) => {
  try {
    const { fullName, username, email, password, securityPin } = req.body;

    // Basic presence check
    if (!fullName || !username || !email || !password || !securityPin) {
      return res.status(400).json({ message: "All fields are required." });
    }

    // Duplicate check
    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }

    const existingUsername = await User.findOne({ username: username.toLowerCase() });
    if (existingUsername) {
      return res.status(409).json({ message: "This username is already taken." });
    }

    // Create user (password hashed via pre-save hook)
    const user = await User.create({ fullName, username, email, password, securityPin });

    const token = generateToken(user._id);

    res.status(201).json({
      token,
      user: {
        _id: user._id,
        fullName: user.fullName,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
      },
    });
  } catch (error) {
    console.error("Signup error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    const user = await User.findOne({ email }).select("+password");
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const token = generateToken(user._id);

    res.json({
      token,
      user: {
        _id: user._id,
        fullName: user.fullName,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// @desc    Forgot Password - Request reset link
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: "Email is required." });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "No account with that email exists." });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(20).toString("hex");

    // Hash token and set to resetPasswordToken field
    user.resetPasswordToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    // Set expire (10 minutes)
    user.resetPasswordExpire = Date.now() + 10 * 60 * 1000;

    await user.save();

    // Create reset URL
    const resetUrl = `${process.env.CLIENT_URL || "http://localhost:5173"}/reset-password/${resetToken}`;

    // Log the link (for local testing)
    console.log(`\n=== PASSWORD RESET LINK ===\nTo reset password, click:\n${resetUrl}\n===========================\n`);

    // Draft email contents
    const emailText = `You are receiving this email because you (or someone else) have requested the reset of a password.
Please click on the following link, or paste this into your browser to complete the process:

${resetUrl}

If you did not request this, please ignore this email and your password will remain unchanged.`;

    const emailHtml = `<div style="font-family: sans-serif; padding: 24px; max-width: 600px; margin: 0 auto; border: 1px solid #e2d9d5; border-radius: 12px; background-color: #fcfbf7; color: #1e1b18;">
      <h2 style="color: #a25f45; border-bottom: 2px solid #e2d9d5; padding-bottom: 12px; margin-top: 0;">WanderTales Password Reset</h2>
      <p>Hello,</p>
      <p>We received a request to reset the password for your WanderTales account.</p>
      <p>Click the button below to choose a new password. This link is valid for 10 minutes:</p>
      <div style="margin: 28px 0; text-align: center;">
        <a href="${resetUrl}" style="background-color: #a25f45; color: #ffffff; padding: 12px 28px; border-radius: 24px; text-decoration: none; font-weight: bold; display: inline-block;">Reset Password</a>
      </div>
      <p style="font-size: 13px; color: #8a7e78; line-height: 1.5;">If the button above does not work, copy and paste the link below into your browser's address bar:</p>
      <p style="font-size: 13px; color: #a25f45; word-break: break-all;">${resetUrl}</p>
      <hr style="border: 0; border-top: 1px solid #e2d9d5; margin: 24px 0;" />
      <p style="font-size: 12px; color: #8a7e78; margin-bottom: 0;">If you did not request a password reset, you can safely ignore this email.</p>
    </div>`;

    // Send the email
    try {
      await sendEmail({
        to: user.email,
        subject: "WanderTales - Password Reset Request",
        text: emailText,
        html: emailHtml,
      });

      res.json({
        message: "Password reset email sent successfully.",
        resetToken,
        resetUrl,
      });
    } catch (emailErr) {
      console.error("Failed to send reset email:", emailErr);
      // Still return the link in response as dev fallback
      res.json({
        message: "Password reset link generated (email send failed).",
        resetToken,
        resetUrl,
      });
    }
  } catch (error) {
    console.error("Forgot password error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// @desc    Reset Password
// @route   POST /api/auth/reset-password/:token
// @access  Public
const resetPassword = async (req, res) => {
  try {
    const { password } = req.body;
    const { token } = req.params;

    if (!password) {
      return res.status(400).json({ message: "New password is required." });
    }

    const resetPasswordToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const user = await User.findOne({
      resetPasswordToken,
      resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired reset token." });
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;

    await user.save();

    res.json({ message: "Password updated successfully! You can now log in." });
  } catch (error) {
    console.error("Reset password error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// @desc    Reset Password using Security PIN
// @route   POST /api/auth/reset-password-with-pin
// @access  Public
const resetPasswordWithPin = async (req, res) => {
  try {
    const { email, securityPin, newPassword } = req.body;

    if (!email || !securityPin || !newPassword) {
      return res.status(400).json({ message: "Email, Security PIN, and new password are required." });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "No account with that email exists." });
    }

    // Check if security PIN matches
    if (user.securityPin !== securityPin) {
      return res.status(400).json({ message: "Invalid Security PIN." });
    }

    // Set new password (will be automatically hashed via pre-save hook)
    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    res.json({ message: "Password updated successfully! You can now log in." });
  } catch (error) {
    console.error("Reset password with PIN error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

module.exports = { signup, login, forgotPassword, resetPassword, resetPasswordWithPin };
