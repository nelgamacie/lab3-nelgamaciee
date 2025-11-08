require("dotenv").config();
const express = require("express");
const cors = require("cors");
const app = express();

const User = require("./models/user");

// Initialize default admin account on server start
(async () => {
  const admin = User.findByUsername("admin");
  if (!admin) {
    await User.createUser({
      username: "admin",
      password: process.env.ADMIN_DEFAULT_PASSWORD,
      role: "Admin",
      firstLogin: true
    });
    console.log("Default admin user created");
  }
})();

app.use(cors());
app.use(express.json());

// Public (no login needed)
app.use("/api/open", require("./routes/open"));

// Authentication routes (login, first-login-change, change-password)
app.use("/api/auth", require("./routes/auth"));

// Secure TA routes (TA or Admin only)
app.use(
  "/api/secure",
  require("./middleware/authMiddleware"),
  require("./middleware/roleMiddleware")(["TA", "Admin"]),
  require("./routes/secure")
);

// Admin-only routes
app.use(
  "/api/admin",
  require("./middleware/authMiddleware"),
  require("./middleware/roleMiddleware")("Admin"),
  require("./routes/admin")
);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
