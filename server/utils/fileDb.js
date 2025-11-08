const fs = require("fs");
const path = require("path");

// Returns absolute path to a JSON file in server/data/
function getFilePath(filename) {
  return path.join(__dirname, "../data", filename);
}

// -----------------------------------------------------------------------------
// readJson(filename)
// Reads and parses a JSON file from server/data.
// Returns an empty array if the file does not exist.
// This prevents errors for first-run scenarios.
// -----------------------------------------------------------------------------
function readJson(filename) {
  const filePath = getFilePath(filename);
  if (!fs.existsSync(filePath)) return [];
  const content = fs.readFileSync(filePath, "utf8");
  return JSON.parse(content || "[]");
}

// -----------------------------------------------------------------------------
// writeJson(filename, data)
// Serializes 'data' into formatted JSON and writes it to server/data.
// Ensures consistent formatting with two-space indentation.
// -----------------------------------------------------------------------------
function writeJson(filename, data) {
  const filePath = getFilePath(filename);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
}

module.exports = {
  readJson,
  writeJson
};
