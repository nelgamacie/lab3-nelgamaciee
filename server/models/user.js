const { readJson, writeJson } = require("server/utils/fileDb.js");
const bcrypt = require("bcrypt");

// JSON file used to store user records
const FILE = "users.json";

// -----------------------------------------------------------------------------
// Returns all users stored in users.json as an array
// -----------------------------------------------------------------------------
function getAllUsers() {
  return readJson(FILE);
}

// -----------------------------------------------------------------------------
// Writes updated users array back to users.json
// -----------------------------------------------------------------------------
function saveUsers(users) {
  writeJson(FILE, users);
}

// -----------------------------------------------------------------------------
// findByUsername(username)
// Searches for a user with matching username.
// Returns user object or undefined.
// -----------------------------------------------------------------------------
function findByUsername(username) {
  const users = getAllUsers();
  return users.find(u => u.username === username);
}

// -----------------------------------------------------------------------------
// createUser({ username, password, role, firstLogin })
// Hashes the password using bcrypt before saving.
// Creates a new user record and appends it to users.json.
// -----------------------------------------------------------------------------
async function createUser({ username, password, role, firstLogin = true }) {
  const users = getAllUsers();

  const hashed = await bcrypt.hash(password, 10);

  const newUser = {
    id: Date.now(),          // simple unique user identifier
    username,
    password: hashed,        // store only hashed passwords
    role,
    firstLogin               // required for mandatory first password change
  };

  users.push(newUser);
  saveUsers(users);

  return newUser;
}

// -----------------------------------------------------------------------------
// updateUser(updatedUser)
// Replaces a user record in users.json with updated information.
// Commonly used for password changes and first-login flag updates.
// -----------------------------------------------------------------------------
function updateUser(updatedUser) {
  const users = getAllUsers();
  const index = users.findIndex(u => u.id === updatedUser.id);
  if (index !== -1) {
    users[index] = updatedUser;
    saveUsers(users);
  }
}

module.exports = {
  getAllUsers,
  findByUsername,
  createUser,
  updateUser
};
