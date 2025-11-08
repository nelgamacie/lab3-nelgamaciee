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
