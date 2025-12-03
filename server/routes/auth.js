const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");




const User = require("../models/user");




// Sanitization helpers
const sanitize = (str) => {
if (typeof str !== "string") return "";
str = str.trim();
str = str.replace(/<[^>]*>?/gm, "");     // strip HTML tags
if (str.length > 100) str = str.slice(0, 100); // limit length
return str;
};




const isEmail = (str) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str);
const isUsername = (str) => /^[A-Za-z0-9._-]{3,30}$/.test(str);




// -----------------------------------------------------------------------------
// POST /api/auth/login  (SANITIZED + USERNAME OR EMAIL)
// -----------------------------------------------------------------------------
router.post("/login", async (req, res) => {
let { username, password } = req.body;




// sanitize input
username = sanitize(username || "");
password = sanitize(password || "");




if (!username || !password) {
  return res.status(400).json({ error: "Username/email and password required" });
}




let user;




// Login via email - check both email field AND username field (username might be an email)
if (isEmail(username)) {
  user = User.getAllUsers().find((u) =>
    (u.email && u.email === username) || u.username === username
  );
}
// Login via username
else if (isUsername(username)) {
  user = User.findByUsername(username);
}
// Invalid format
else {
  return res.status(400).json({ error: "Invalid username or email format" });
}




if (!user) {
  return res.status(401).json({ error: "Invalid username or password" });
}




// Validate password
const match = await bcrypt.compare(password, user.password);
if (!match) {
  return res.status(401).json({ error: "Invalid username or password" });
}




// First login must trigger password-change page
if (user.firstLogin) {
  return res.json({ firstLogin: true });
}




// Generate JWT
const token = jwt.sign(
  { id: user.id, username: user.username, role: user.role },
  process.env.JWT_SECRET,
  { expiresIn: "2h" }
);




res.json({ token, role: user.role });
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




if (!user.firstLogin) {
  return res.status(400).json({ error: "Password change not required" });
}




const isMatch = await bcrypt.compare(oldPassword, user.password);
if (!isMatch) {
  return res.status(401).json({ error: "Incorrect current password" });
}




// ❗ NEW REQUIRED CHECK
const isSame = await bcrypt.compare(newPassword, user.password);
if (isSame) {
  return res.status(400).json({
    error: "New password must be different from the old password"
  });
}




const hashed = await bcrypt.hash(newPassword, 10);
user.password = hashed;
user.firstLogin = false;




User.updateUser(user);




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
