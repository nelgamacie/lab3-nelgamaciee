const express = require("express");
const router = express.Router();

const {
  getAllCourses,
  saveCourses,
  getAllSheets
} = require("../models/dataModels");

// -----------------------------------------------------------------------------
// Only TA and Admin should reach these routes.
// -----------------------------------------------------------------------------


// -----------------------------------------------------------------------------
// POST /api/secure/course
// Create a new course
// Requirements:
// - must include termCode, name, section
// - must be unique (no duplicate termCode + section)
// -----------------------------------------------------------------------------
router.post("/course", (req, res) => {
  const { termCode, name, section } = req.body;

  if (!termCode || !name || !section) {
    return res.status(400).json({ error: "Missing course fields" });
  }

  const courses = getAllCourses();

  const duplicate = courses.find(
    c => c.termCode === termCode && c.section === section
  );

  if (duplicate) {
    return res.status(409).json({ error: "Course already exists" });
  }

  const newCourse = {
    id: Date.now(),
    termCode,
    name,
    section,
    members: []
  };

  courses.push(newCourse);
  saveCourses(courses);

  res.json({ message: "Course created", course: newCourse });
});


// -----------------------------------------------------------------------------
// PUT /api/secure/course/:id
// Modify an existing course
// Requirements:
// - Can edit name, termCode, section
// - If course has a signup sheet, only name is editable
// - Cannot modify to duplicate an existing termCode+section pair
// -----------------------------------------------------------------------------
router.put("/course/:id", (req, res) => {
  const courseId = Number(req.params.id);
  const { termCode, name, section } = req.body;

  const courses = getAllCourses();
  const sheets = getAllSheets();

  const course = courses.find(c => c.id === courseId);
  if (!course) {
    return res.status(404).json({ error: "Course not found" });
  }

  // Check if course has signup sheets
  const hasSheets = sheets.some(s => s.courseId === courseId);

  // If course has sheets, only name can change
  if (hasSheets) {
    if (!name) {
      return res
        .status(400)
        .json({ error: "Only course name can be edited once sheets exist" });
    }
    course.name = name;
    saveCourses(courses);
    return res.json({ message: "Course updated (name only)", course });
  }

  // Validate duplicate termCode + section
  const duplicate = courses.find(
    c =>
      c.id !== courseId &&
      c.termCode === termCode &&
      c.section === section
  );

  if (duplicate) {
    return res.status(409).json({ error: "Duplicate course term+section" });
  }

  if (!termCode || !name || !section) {
    return res.status(400).json({ error: "Missing fields" });
  }

  course.termCode = termCode;
  course.name = name;
  course.section = section;

  saveCourses(courses);

  res.json({ message: "Course updated", course });
});


// -----------------------------------------------------------------------------
// DELETE /api/secure/course/:id
// Requirements:
// - Must fail if course has associated signup sheets
// -----------------------------------------------------------------------------
router.delete("/course/:id", (req, res) => {
  const courseId = Number(req.params.id);

  const courses = getAllCourses();
  const sheets = getAllSheets();

  const course = courses.find(c => c.id === courseId);
  if (!course) {
    return res.status(404).json({ error: "Course not found" });
  }

  const hasSheets = sheets.some(s => s.courseId === courseId);
  if (hasSheets) {
    return res.status(409).json({
      error: "Cannot delete course with existing signup sheets"
    });
  }

  const updatedCourses = courses.filter(c => c.id !== courseId);
  saveCourses(updatedCourses);

  res.json({ message: "Course deleted" });
});

module.exports = router;


// -----------------------------------------------------------------------------
// POST /api/secure/course/:id/member
// Add a SINGLE member (TA creates student accounts manually)
//
// Required fields:
// - firstName
// - lastName
// - username
// - password
//
// Failure cases:
// - username already exists in course
// -----------------------------------------------------------------------------
router.post("/course/:id/member", async (req, res) => {
    const courseId = Number(req.params.id);
    const { firstName, lastName, username, password } = req.body;
  
    if (!firstName || !lastName || !username || !password) {
      return res.status(400).json({ error: "Missing fields" });
    }
  
    const courses = getAllCourses();
    const course = courses.find(c => c.id === courseId);
  
    if (!course) {
      return res.status(404).json({ error: "Course not found" });
    }
  
    // Check duplicates only inside this course
    const exists = course.members.some(m => m.username === username);
    if (exists) {
      return res.status(409).json({ error: "User already exists in course" });
    }
  
    // Create user account globally
    await User.createUser({
      username,
      password,
      role: "Student",
      firstLogin: true
    });
  
    // Add to course membership list
    course.members.push({
      username,
      firstName,
      lastName
    });
  
    saveCourses(courses);
  
    res.json({ message: "Member added to course" });
  });

  
  // -----------------------------------------------------------------------------
// DELETE /api/secure/course/:id/member/:username
// Remove a member from a course
//
// Failure case:
// - member has existing signups in any slot of any sheet belonging to this course
// -----------------------------------------------------------------------------
router.delete("/course/:id/member/:username", (req, res) => {
    const courseId = Number(req.params.id);
    const username = req.params.username;
  
    const courses = getAllCourses();
    const sheets = getAllSheets();
    const slots = getAllSlots();
  
    const course = courses.find(c => c.id === courseId);
    if (!course) {
      return res.status(404).json({ error: "Course not found" });
    }
  
    // Check if user has signups in any slot of any sheet for this course
    const courseSheets = sheets.filter(s => s.courseId === courseId);
    const courseSheetIds = courseSheets.map(s => s.id);
  
    const hasSignup = slots.some(
      slot =>
        courseSheetIds.includes(slot.sheetId) &&
        slot.members &&
        slot.members.includes(username)
    );
  
    if (hasSignup) {
      return res.status(409).json({
        error: "Cannot delete member who has existing slot signups"
      });
    }
  
    // Remove from course member list
    course.members = course.members.filter(m => m.username !== username);
    saveCourses(courses);
  
    res.json({ message: "Member removed from course" });
  });

  // -----------------------------------------------------------------------------
// POST /api/secure/course/:id/members-csv
// Add multiple members via CSV:
// format: "last-name, first-name, user-name, password"
//
// Requirements:
// - Only add members not already in the course
// - Do NOT overwrite existing users
// -----------------------------------------------------------------------------
router.post("/course/:id/members-csv", async (req, res) => {
    const courseId = Number(req.params.id);
    const csvText = req.body.csv;
  
    if (!csvText) {
      return res.status(400).json({ error: "CSV content missing" });
    }
  
    const courses = getAllCourses();
    const course = courses.find(c => c.id === courseId);
  
    if (!course) {
      return res.status(404).json({ error: "Course not found" });
    }
  
    const lines = csvText.split("\n").map(l => l.trim()).filter(l => l.length > 0);
  
    let addedCount = 0;
  
    for (const line of lines) {
      const parts = line.split(",").map(s => s.trim());
      if (parts.length !== 4) {
        continue;
      }
  
      const [lastName, firstName, username, password] = parts;
  
      const existsInCourse = course.members.some(m => m.username === username);
      if (existsInCourse) {
        continue;
      }
  
      const existsGlobally = User.findByUsername(username);
      if (!existsGlobally) {
        await User.createUser({
          username,
          password,
          role: "Student",
          firstLogin: true
        });
      }
  
      course.members.push({
        username,
        firstName,
        lastName
      });
  
      addedCount++;
    }
  
    saveCourses(courses);
  
    res.json({
      message: "CSV processed",
      added: addedCount
    });
  });
  
