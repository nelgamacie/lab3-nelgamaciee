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
  // Normalize query: trim, lowercase, and remove all whitespace
  const query = (req.query.course || "").trim().toLowerCase().replace(/\s+/g, "");

  // Empty search returns nothing
  if (!query) {
    return res.json([]);
  }

  const courses = getAllCourses();
  const sheets = getAllSheets();

  // Filter courses by termCode or name (normalize for comparison)
  const results = courses
    .filter(c => {
      const normalizedTermCode = c.termCode.toLowerCase().replace(/\s+/g, "");
      const normalizedName = c.name.toLowerCase().replace(/\s+/g, "");
      return normalizedTermCode.includes(query) || normalizedName.includes(query);
    })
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

  const slots = getAllSlots()
    .filter(s => s.sheetId === sheetId)
    .map(slot => ({
      ...slot,
      signupCount: slot.members ? slot.members.length : 0
    }));

  res.json({
    sheet,
    slots
  });
});

module.exports = router;
