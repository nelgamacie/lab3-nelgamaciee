const { readJson, writeJson } = require("../utils/fileDb");
const bcrypt = require("bcrypt");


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
// createUser({ username, password, role, firstLogin, email })
// Hashes the password using bcrypt before saving.
// Creates a new user record and appends it to users.json.
// Email is optional - if not provided, username can be used as email.
// -----------------------------------------------------------------------------
async function createUser({ username, password, role, firstLogin = true, email }) {
 const users = getAllUsers();


 const hashed = await bcrypt.hash(password, 10);


 const newUser = {
   id: Date.now(),
   username,
   password: hashed,
   role,
   firstLogin
 };


 // Store email if provided
 if (email) {
   newUser.email = email;
 }


 users.push(newUser);
 saveUsers(users);


 return newUser;
}


// -----------------------------------------------------------------------------
// updateUser(updatedUser)
// Replaces a user record in users.json with updated information
// -----------------------------------------------------------------------------
function updateUser(updatedUser) {
 if (!updatedUser || !updatedUser.id) {
   throw new Error("Invalid user object: missing id");
 }


 const users = getAllUsers();
 const index = users.findIndex(u => u.id === updatedUser.id);


 if (index === -1) {
   throw new Error(`User with id ${updatedUser.id} not found`);
 }


 users[index] = updatedUser;
 saveUsers(users);
}


// -----------------------------------------------------------------------------
// deleteUser(username)
// Permanently removes a user from users.json by username
// Used by Admin to remove TA accounts
// -----------------------------------------------------------------------------
function deleteUser(username) {
 const users = getAllUsers();
 const filtered = users.filter(u => u.username !== username);
 saveUsers(filtered);
}


// -----------------------------------------------------------------------------
// updatePassword(username, newPassword, forceFirstLogin)
// Hashes and updates a user's password.
// If forceFirstLogin === true, sets firstLogin flag.
// Used by Admin to reset passwords.
// -----------------------------------------------------------------------------
async function updatePassword(username, newPassword, forceFirstLogin = false) {
 const users = getAllUsers();
 const user = users.find(u => u.username === username);
 if (!user) return null;


 const hashed = await bcrypt.hash(newPassword, 10);
 user.password = hashed;


 if (forceFirstLogin) {
   user.firstLogin = true;
 }


 saveUsers(users);
 return user;
}


// -----------------------------------------------------------------------------
// setRole(username, newRole)
// Allows Admin to promote/demote TA <-> Student.
// -----------------------------------------------------------------------------
function setRole(username, newRole) {
 const users = getAllUsers();
 const user = users.find(u => u.username === username);
 if (!user) return null;


 user.role = newRole;
 saveUsers(users);
 return user;
}


module.exports = {
 getAllUsers,
 findByUsername,
 createUser,
 updateUser,
 updatePassword,
 setRole
 ,
 deleteUser
};


