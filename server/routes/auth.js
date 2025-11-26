const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");

const User = require("../models/user");

// -----------------------------------------------------------------------------
// POST /api/auth/login
// Logs in an existing user.
// - Validates username and password
// - Rejects unknown user
// - Rejects incorrect password
// - If this is the first login, server responds with { firstLogin: true }
// - Otherwise returns a JWT and user role
// -----------------------------------------------------------------------------
router.post("/login", async (req, res) => {
  const { username, password } = req.body;

  // Both fields required
  if (!username || !password) {
    return res.status(400).json({ error: "Username and password required" });
  }

  const user = User.findByUsername(username);
  if (!user) {
    return res.status(401).json({ error: "Invalid username or password" });
  }

  // Validate password
  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return res.status(401).json({ error: "Invalid username or password" });
  }

  // Force password change on first login
  if (user.firstLogin) {
    return res.json({ firstLogin: true });
  }

  // Generate JWT
  const token = jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "2h" }
  );

  res.json({
    token,
    role: user.role
  });
});

// -----------------------------------------------------------------------------
// POST /api/auth/first-login-change
// Mandatory password change required before full access.
// - Requires: username, oldPassword, newPassword
// - Verifies old password
// - If correct, updates user password and marks firstLogin = false
// - User must log in again after this
// -----------------------------------------------------------------------------
router.post("/first-login-change", async (req, res) => {
  const { username, oldPassword, newPassword } = req.body;

  if (!username || !oldPassword || !newPassword) {
    return res.status(400).json({ error: "All fields are required" });
  }

  const user = User.findByUsername(username);
  if (!user) {
    return res.status(400).json({ error: "User not found" });
  }

  // Ensure user is actually in firstLogin mode
  if (!user.firstLogin) {
    return res.status(400).json({ error: "Password change not required" });
  }

  const isMatch = await bcrypt.compare(oldPassword, user.password);
  if (!isMatch) {
    return res.status(401).json({ error: "Incorrect current password" });
  }

  // Update to new password
  const hashed = await bcrypt.hash(newPassword, 10);
  user.password = hashed;
  user.firstLogin = false;

  User.updateUser(user);

  // Requirement: user must be logged out after changing password
  res.json({ success: true, message: "Password updated. Please log in again." });
});

// -----------------------------------------------------------------------------
// POST /api/auth/change-password
// Standard authenticated password change.
// - Requires: username, currentPassword, newPassword
// - Validates current password
// - Updates password
// -----------------------------------------------------------------------------
router.post("/change-password", async (req, res) => {
  const { username, currentPassword, newPassword } = req.body;

  if (!username || !currentPassword || !newPassword) {
    return res.status(400).json({ error: "All fields are required" });
  }

  const user = User.findByUsername(username);
  if (!user) {
    return res.status(400).json({ error: "User not found" });
  }

  const isMatch = await bcrypt.compare(currentPassword, user.password);
  if (!isMatch) {
    return res.status(401).json({ error: "Incorrect current password" });
  }

  // Do NOT allow using the same password
const isSame = await bcrypt.compare(newPassword, user.password);
if (isSame) {
  return res.status(400).json({
    error: "New password cannot be the same as the old password"
  });
}


  const hashed = await bcrypt.hash(newPassword, 10);
  user.password = hashed;

  User.updateUser(user);

  res.json({ success: true, message: "Password updated successfully" });
});

module.exports = router;
