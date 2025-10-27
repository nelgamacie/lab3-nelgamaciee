// Import required modules for server setup
const express = require("express");
const fs = require("fs-extra"); // For file read/write operations
const path = require("path"); // For working with file paths
const bodyParser = require("body-parser");
const app = express();
const PORT = 3000;

// ------------------------------
// Middleware setup
// ------------------------------
app.use(bodyParser.json()); // Allows the server to read JSON bodies in POST/PUT requests
app.use(express.static(path.join(__dirname, "../client"))); // Serves front-end files from the "client" folder

// ------------------------------
// Data setup
// ------------------------------
// Folder where data will be stored
const DATA_DIR = path.join(__dirname, "data");
// Path to the main JSON file that stores all app data
const APPDATA_FILE = path.join(DATA_DIR, "appData.json");


// ------------------------------
// Create a new course
// ------------------------------
app.post("/api/course", async (req, res) => {
  // Clean and validate user inputs
  const term = sanitizeNumber(req.body.term, 1, 9999);
  const section = sanitizeNumber(req.body.section, 1, 99, 1);
  const name = sanitizeText(req.body.name, 100);
  if (!term || !name)
    return res.status(400).json({ error: "Missing required parameters." });

  const data = await loadAppData();

  // Check if the same course (term + section) already exists
  if (data.courses.find((c) => c.term === term && c.section === section))
    return res
      .status(400)
      .json({ error: `Course ${term}-${section} already exists.` });

  // Create a new course object with empty members and signups
  const newCourse = { term, section, name, members: [], signups: [] };

  // Add it to the list of courses and save
  data.courses.push(newCourse);
  await saveAppData(data);

  // Send confirmation back to the client
  res.json({ success: true, message: `Course '${name}' created.`, course: newCourse });
});

// ------------------------------
// Get a list of all courses
// ------------------------------
app.get("/api/courses", async (_, res) => {
  const data = await loadAppData();
  res.json(data.courses); // Return all courses as JSON
});

// ------------------------------
// Delete a course
// ------------------------------
app.delete("/api/course", async (req, res) => {
  const term = sanitizeNumber(req.body.term);
  const section = sanitizeNumber(req.body.section, 1, 99, 1);

  const data = await loadAppData();
  // Find the index of the course to delete
  const idx = data.courses.findIndex((c) => c.term === term && c.section === section);
  if (idx === -1) return res.status(404).json({ error: "Course not found." });

  // Remove the course and save the updated data
  const deleted = data.courses.splice(idx, 1);
  await saveAppData(data);

  res.json({ success: true, message: `Deleted course '${deleted[0].name}'.` });
});

// ------------------------------------------------------
// Member Management (within each course)
// ------------------------------------------------------

// Add one or more members to a specific course
app.post("/api/members", async (req, res) => {
  const term = sanitizeNumber(req.body.term);
  const section = sanitizeNumber(req.body.section, 1, 99, 1);
  const members = Array.isArray(req.body.members) ? req.body.members : [];

  if (!term || members.length === 0)
    return res.status(400).json({ error: "Missing parameters." });

  const data = await loadAppData();
  const course = data.courses.find((c) => c.term === term && c.section === section);
  if (!course) return res.status(404).json({ error: "Course not found." });

  const ignored = []; // Keep track of duplicates
  let added = 0;

  // Loop through each member and add if not already in the list
  members.forEach((m) => {
    const id = sanitizeText(m.id, 8);
    if (!id) return;

    if (course.members.find((mem) => mem.id === id)) {
      ignored.push(id); // Member already exists
    } else {
      // Add new member object
      course.members.push({
        id,
        first: sanitizeText(m.first, 200),
        last: sanitizeText(m.last, 200),
        role: sanitizeText(m.role, 10),
      });
      added++;
    }
  });

  // Save updated data
  await saveAppData(data);

  // Respond with how many members were added or ignored
  res.json({ success: true, message: `${added} added, ${ignored.length} ignored.` });
});

// Get all members for a given course
app.get("/api/members", async (req, res) => {
  const term = sanitizeNumber(req.query.term);
  const section = sanitizeNumber(req.query.section, 1, 99, 1);
  const role = sanitizeText(req.query.role, 10);

  const data = await loadAppData();
  const course = data.courses.find((c) => c.term === term && c.section === section);
  if (!course) return res.status(404).json({ error: "Course not found." });

  // Optionally filter by role if provided
  const members =
    !role || role.trim() === ""
      ? course.members
      : course.members.filter((m) => m.role.toLowerCase() === role.toLowerCase());

  res.json(members);
});

// Delete selected members from a specific course
app.delete("/api/members", async (req, res) => {
  const term = sanitizeNumber(req.body.term);
  const section = sanitizeNumber(req.body.section, 1, 99, 1);
  const ids = Array.isArray(req.body.ids) ? req.body.ids : [];

  const data = await loadAppData();
  const course = data.courses.find((c) => c.term === term && c.section === section);
  if (!course) return res.status(404).json({ error: "Course not found." });

  const before = course.members.length;

  // Remove any member whose ID matches one from the list
  course.members = course.members.filter((m) => !ids.includes(m.id));

  await saveAppData(data);

  // Send back how many members were removed
  res.json({ success: true, message: `${before - course.members.length} deleted.` });
});
});
