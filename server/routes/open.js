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
  const q = (req.query.course || "").trim().toLowerCase();

  // Get all courses from dataModels
  const courses = getAllCourses().filter(c =>
    c.termCode.toLowerCase().includes(q) ||
    c.name.toLowerCase().includes(q)
  );

  // Attach sheets & slots
  const allSheets = getAllSheets();
  const allSlots = getAllSlots();

  const result = courses.map(c => {
    const sheets = allSheets
      .filter(s => s.courseId === c.id)
      .map(sheet => ({
        ...sheet,
        slots: allSlots
          .filter(sl => sl.sheetId === sheet.id)
          .map(sl => ({
            ...sl,
            signupCount: sl.signups?.length || 0
          }))
      }));

    return {
      course: c,
      sheets
    };
  });

  res.json(result);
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
