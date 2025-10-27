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

// ---------- Helper Functions ----------

// Removes any unwanted or unsafe characters from user input (basic sanitization)
function sanitizeText(str, max = 200) {
  if (typeof str !== "string") return "";
  return str.replace(/[<>]/g, "").substring(0, max).trim();
}

// Ensures any numeric input is valid and within range
function sanitizeNumber(n, min = 0, max = 9999, def = 0) {
  const num = parseInt(n);
  if (isNaN(num) || num < min || num > max) return def;
  return num;
}

// Reads and loads data from the main appData.json file
async function loadAppData() {
  await fs.ensureDir(DATA_DIR); // Make sure the "data" directory exists
  try {
    return await fs.readJSON(APPDATA_FILE); // Read the JSON file if it exists
  } catch {
    // If file doesn’t exist yet, return default structure
    return { courses: [], grades: {} };
  }
}

// Saves updated data back to appData.json
async function saveAppData(data) {
  await fs.ensureDir(DATA_DIR); // Make sure directory exists
  await fs.writeJSON(APPDATA_FILE, data, { spaces: 2 }); // Save data with formatting
}

// ------------------------------------------------------
// 1️⃣ COURSE + MEMBER MANAGEMENT
// ------------------------------------------------------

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

// ------------------------------------------------------
// 2️⃣ SIGN-UP SHEETS & SLOTS
// ------------------------------------------------------

// Create a new sign-up sheet for a specific course
app.post("/api/signup", async (req, res) => {
    // Extract and sanitize input data
    const { term, section } = req.body;
    const name = sanitizeText(req.body.name, 100);
    const notBefore = sanitizeText(req.body.notBefore);
    const notAfter = sanitizeText(req.body.notAfter);
  
    // Validate required fields
    if (!term || !name || !notBefore || !notAfter)
      return res.status(400).json({ error: "Missing parameters." });
  
    // Load stored data and find the correct course
    const data = await loadAppData();
    const course = data.courses.find(
      (c) => c.term === parseInt(term) && c.section === parseInt(section)
    );
    if (!course) return res.status(404).json({ error: "Course not found." });
  
    // Create a new sign-up sheet object inside the selected course
    course.signups = course.signups || [];
    const newID = course.signups.length
      ? Math.max(...course.signups.map((s) => s.id)) + 1
      : 1;
    const newSheet = { id: newID, name, notBefore, notAfter, slots: [] };
  
    // Add it to the course and save data
    course.signups.push(newSheet);
    await saveAppData(data);
  
    // Return success message with the new sheet details
    res.json({ success: true, message: "Signup sheet created.", sheet: newSheet });
  });
  
  // Get all sign-up sheets for a specific course
  app.get("/api/signups", async (req, res) => {
    const term = parseInt(req.query.term);
    const section = parseInt(req.query.section);
  
    const data = await loadAppData();
    const course = data.courses.find(
      (c) => c.term === term && c.section === section
    );
  
    // Return all signup sheets for that course, or empty array if none exist
    res.json(course?.signups || []);
  });
  
  // Delete a sign-up sheet by its ID
  app.delete("/api/signup", async (req, res) => {
    const id = sanitizeNumber(req.body.id);
    const data = await loadAppData();
  
    // Loop through all courses to find the sheet
    for (const c of data.courses) {
      const idx = c.signups?.findIndex((s) => s.id === id);
      if (idx > -1) {
        const deleted = c.signups.splice(idx, 1);
        await saveAppData(data);
        return res.json({ success: true, message: `Deleted '${deleted[0].name}'.` });
      }
    }
    res.status(404).json({ error: "Signup sheet not found." });
  });
  
  
  // ------------------------------
  // SLOT MANAGEMENT
  // ------------------------------
  
  // Create time slots for a specific sign-up sheet
  app.post("/api/slots", async (req, res) => {
    const signupID = sanitizeNumber(req.body.signupID);
    const start = sanitizeText(req.body.start);
    const duration = sanitizeNumber(req.body.duration, 1, 240);
    const numSlots = sanitizeNumber(req.body.numSlots, 1, 99);
    const maxMembers = sanitizeNumber(req.body.maxMembers, 1, 99);
  
    // Ensure all inputs are valid before proceeding
    if (!signupID || !start || !duration || !numSlots || !maxMembers)
      return res.status(400).json({ error: "Missing parameters." });
  
    const data = await loadAppData();
  
    // Find the matching signup sheet by ID
    for (const c of data.courses) {
      const sheet = (c.signups || []).find((s) => s.id === signupID);
      if (sheet) {
        // Determine base slot ID so IDs stay unique
        const baseID = sheet.slots.length
          ? Math.max(...sheet.slots.map((sl) => sl.id)) + 1
          : 1;
  
        // Create all requested slots in one go
        const newSlots = [];
        for (let i = 0; i < numSlots; i++) {
          newSlots.push({
            id: baseID + i,
            start,
            duration,
            maxMembers,
            members: [],
          });
        }
  
        // Save new slots under this signup sheet
        sheet.slots.push(...newSlots);
        await saveAppData(data);
  
        return res.json({ success: true, message: `${numSlots} slots added.`, slots: newSlots });
      }
    }
    res.status(404).json({ error: "Signup sheet not found." });
  });
  
  // Retrieve all slots for a specific sign-up sheet
  app.get("/api/slots", async (req, res) => {
    const signupID = sanitizeNumber(req.query.signupID);
    const data = await loadAppData();
  
    // Look through all courses and find the signup sheet
    for (const c of data.courses) {
      const sheet = (c.signups || []).find((s) => s.id === signupID);
      if (sheet) return res.json(sheet.slots || []);
    }
  
    res.status(404).json({ error: "Signup sheet not found." });
  });
  
  
  // ------------------------------
  // SLOT MODIFICATION
  // ------------------------------
  
  // Edit an existing slot’s details (like duration, time, or max members)
  app.put("/api/slot", async (req, res) => {
    const id = sanitizeNumber(req.body.id);
    const updates = req.body.updates || {};
    const data = await loadAppData();
  
    // Loop through all courses and their signup sheets
    for (const c of data.courses) {
      for (const s of c.signups || []) {
        const slot = (s.slots || []).find((sl) => sl.id === id);
        if (slot) {
          // If slot already has members, warn instead of modifying
          if (slot.members.length > 0)
            return res.json({ warning: "Slot already has members.", members: slot.members });
  
          // Apply changes to slot (only allowed fields)
          Object.assign(slot, updates);
          await saveAppData(data);
          return res.json({ success: true, message: "Slot updated.", slot });
        }
      }
    }
    res.status(404).json({ error: "Slot not found." });
  });
  
  
  // ------------------------------
  // MEMBER SIGN-UP & REMOVAL
  // ------------------------------
  
  // Add a member to a specific slot in a signup sheet
  app.post("/api/signup/member", async (req, res) => {
    const signupID = sanitizeNumber(req.body.signupID);
    const slotID = sanitizeNumber(req.body.slotID);
    const memberID = sanitizeText(req.body.memberID, 8);
    const data = await loadAppData();
  
    // Search through all courses and signups
    for (const c of data.courses) {
      const sheet = (c.signups || []).find((s) => s.id === signupID);
      if (!sheet) continue;
  
      const slot = sheet.slots.find((sl) => sl.id === slotID);
      if (!slot) return res.status(404).json({ error: "Slot not found." });
  
      // Prevent duplicate sign-ups or overfilling the slot
      if (slot.members.find((m) => m.id === memberID))
        return res.status(400).json({ error: "Member already signed up." });
      if (slot.members.length >= slot.maxMembers)
        return res.status(400).json({ error: "Slot is full." });
  
      // Add the member to the slot
      slot.members.push({ id: memberID });
      await saveAppData(data);
      return res.json({ success: true, message: `Member ${memberID} signed up.` });
    }
  
    res.status(404).json({ error: "Signup sheet not found." });
  });
  
  // Remove a member from their assigned slot
  app.delete("/api/signup/member", async (req, res) => {
    const signupID = sanitizeNumber(req.body.signupID);
    const memberID = sanitizeText(req.body.memberID, 8);
    const data = await loadAppData();
  
    // Find the signup sheet and remove member from its slots
    for (const c of data.courses) {
      const sheet = (c.signups || []).find((s) => s.id === signupID);
      if (!sheet) continue;
  
      // Search through each slot to find the member
      for (const slot of sheet.slots || []) {
        const index = slot.members.findIndex((m) => m.id === memberID);
        if (index !== -1) {
          // Remove member and save changes
          slot.members.splice(index, 1);
          await saveAppData(data);
          return res.json({
            success: true,
            message: `Member ${memberID} removed from slot ${slot.id}.`,
          });
        }
      }
    }
  
    res.status(404).json({ error: "Member not found in any slot." });
  });
  // ------------------------------------------------------
// 3️⃣ GRADING MANAGEMENT
// ------------------------------------------------------

// Add or update a member’s grade for a specific signup sheet
app.put("/api/grade", async (req, res) => {
    // Clean and validate all incoming data
    const memberID = sanitizeText(req.body.memberID, 8);
    const sheetID = sanitizeNumber(req.body.sheetID);
    const grade = sanitizeNumber(req.body.grade, 0, 999);
    const comment = sanitizeText(req.body.comment, 500);
  
    // Both memberID and sheetID are required
    if (!memberID || !sheetID)
      return res.status(400).json({ error: "Missing parameters." });
  
    const data = await loadAppData();
  
    // Ensure there’s a grade record for this member
    data.grades[memberID] = data.grades[memberID] || {};
  
    // If a grade already exists, update it — otherwise, create a new one
    const existing = data.grades[memberID][sheetID];
    if (existing) {
      // Append new comments and overwrite grade
      existing.comment = (existing.comment + " " + comment).trim();
      existing.grade = grade;
    } else {
      // Create new entry for this member + sheet combination
      data.grades[memberID][sheetID] = { grade, comment };
    }
  
    // Save everything to the JSON file
    await saveAppData(data);
  
    // Return confirmation and the updated grade record
    res.json({
      success: true,
      message: "Grade saved.",
      data: data.grades[memberID][sheetID],
    });
  });
  
  
  // Retrieve grades for all members signed up in a specific slot
  app.get("/api/grades", async (req, res) => {
    const slotID = sanitizeNumber(req.query.slotID);
    const data = await loadAppData();
  
    // Variables used to store what we find while searching
    let foundSlot = null,
        foundSheet = null,
        courseFound = null;
  
    // Look through all courses → sign-up sheets → slots
    for (const c of data.courses) {
      for (const s of c.signups || []) {
        const slot = (s.slots || []).find((sl) => sl.id === slotID);
        if (slot) {
          foundSlot = slot;
          foundSheet = s;
          courseFound = c;
          break;
        }
      }
      if (foundSlot) break;
    }
  
    // If slot isn’t found, return an error
    if (!foundSlot) return res.status(404).json({ error: "Slot not found." });
  
    // Build a list of all members in this slot with their grades and comments
    const result = (foundSlot.members || []).map((m) => {
      const memberID = m.id;
  
      // Find member’s full name from the course list
      const courseMem =
        (courseFound.members || []).find((mem) => mem.id === memberID) || {};
  
      // Get their grade entry (if one exists)
      const entry = (data.grades[memberID] || {})[foundSheet.id] || {};
  
      // Return combined details (name + grade + comment)
      return {
        memberID,
        first: courseMem.first || "",
        last: courseMem.last || "",
        grade: entry.grade ?? null,
        comment: entry.comment || "",
      };
    });
  
    // Send all grade data for this slot back to the front end
    res.json(result);
  });
  
  // ------------------------------------------------------
  // Server Start
  // ------------------------------------------------------
  
  // Start the Express server on port 3000
  app.listen(PORT, () => {
    console.log(`✅ REST API running at http://localhost:${PORT}`);
  });
  