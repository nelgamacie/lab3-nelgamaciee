const express = require("express");
const router = express.Router();

const {
  getAllCourses,
  getAllSheets,
  getAllSlots,
  findSheetById
} = require("../models/dataModels");

// -----------------------------------------------------------------------------
// GET /api/open/search?course=code
// Search courses and their signup sheets by course code (case-insensitive).
// This satisfies:
// - Start page search
// - Show all matching courses
// - Show all signup sheets belonging to each course
// -----------------------------------------------------------------------------
router.get("/search", (req, res) => {
  const query = (req.query.course || "").trim().toLowerCase();

  // Empty search returns nothing
  if (!query) {
    return res.json([]);
  }

  const courses = getAllCourses();
  const sheets = getAllSheets();

  // Filter courses by termCode or name
  const results = courses
    .filter(c =>
      c.termCode.toLowerCase().includes(query) ||
      c.name.toLowerCase().includes(query)
    )
    .map(course => {
      const courseSheets = sheets.filter(s => s.courseId === course.id);
      return {
        course,
        sheets: courseSheets
      };
    });

  res.json(results);
});

// -----------------------------------------------------------------------------
// GET /api/open/sheet/:id
// Expands a sheet to show:
// - all slots
// - dates/times
// - capacity
// - number of signups
// Satisfies requirement:
//   “Be able to expand each search result to view all slots”
// -----------------------------------------------------------------------------
router.get("/sheet/:id", (req, res) => {
  const sheetId = Number(req.params.id);

  const sheet = findSheetById(sheetId);
  if (!sheet) {
    return res.status(404).json({ error: "Signup sheet not found" });
  }

  const slots = getAllSlots().filter(s => s.sheetId === sheetId);

  res.json({
    sheet,
    slots
  });
});

module.exports = router;
