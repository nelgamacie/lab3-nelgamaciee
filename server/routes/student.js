const express = require("express");
const router = express.Router();

const {
  getAllCourses,
  getAllSheets,
  getAllSlots,
  saveSlots
} = require("../models/dataModels");

// -----------------------------------------------------------------------------
// GET /api/student/my-slots
// Show ALL slots the student is signed up for
// -----------------------------------------------------------------------------
router.get("/my-slots", (req, res) => {
  const username = req.user.username;

  const slots = getAllSlots().filter(
    s => s.members && s.members.includes(username)
  );

  const sheets = getAllSheets();
  const courses = getAllCourses();

  const result = slots.map(slot => {
    const sheet = sheets.find(s => s.id === slot.sheetId);
    const course = courses.find(c => c.id === sheet.courseId);

    // Look up grade if present
    let grade = null;
    if (slot.grades) {
      grade = slot.grades.find(g => g.username === username) || null;
    }

    return {
      slot,
      sheet,
      course,
      grade
    };
  });

  res.json(result);
});

// -----------------------------------------------------------------------------
// GET /api/student/available-slots
// Return all slots in all courses where:
// - slot is >1 hour away
// - slot is not full
// - student not already signed up
// -----------------------------------------------------------------------------
router.get("/available-slots", (req, res) => {
  const username = req.user.username;
  const now = new Date();

  const slots = getAllSlots();
  const sheets = getAllSheets();
  const courses = getAllCourses();

  const result = slots
    .filter(s => {
      const start = new Date(s.startTime);

      // must be >1 hour away
      if (start - now <= 60 * 60 * 1000) return false;

      // must not be full
      if (s.members.length >= s.maxMembers) return false;

      // must not already be signed up
      if (s.members.includes(username)) return false;

      return true;
    })
    .map(slot => {
      const sheet = sheets.find(s => s.id === slot.sheetId);
      const course = courses.find(c => c.id === sheet.courseId);

      return {
        slot,
        sheet,
        course
      };
    });

  res.json(result);
});

// -----------------------------------------------------------------------------
// POST /api/student/signup/:slotId
// Student signs up for a slot
// -----------------------------------------------------------------------------
router.post("/signup/:slotId", (req, res) => {
  const slotId = Number(req.params.slotId);
  const username = req.user.username;

  const slots = getAllSlots();
  const slot = slots.find(s => s.id === slotId);

  if (!slot) {
    return res.status(404).json({ error: "Slot not found" });
  }

  const now = new Date();
  const start = new Date(slot.startTime);

  // must be >1 hour away
  if (start - now <= 60 * 60 * 1000) {
    return res.status(409).json({ error: "Slot starts in less than 1 hour" });
  }

  // cannot sign up twice
  if (slot.members.includes(username)) {
    return res.status(409).json({ error: "Already signed up" });
  }

  // cannot sign up if slot is full
  if (slot.members.length >= slot.maxMembers) {
    return res.status(409).json({ error: "Slot is full" });
  }

  slot.members.push(username);
  saveSlots(slots);

  res.json({ message: "Signup successful", slot });
});

// -----------------------------------------------------------------------------
// POST /api/student/leave/:slotId
// Student leaves a slot
// -----------------------------------------------------------------------------
router.post("/leave/:slotId", (req, res) => {
  const slotId = Number(req.params.slotId);
  const username = req.user.username;

  const slots = getAllSlots();
  const slot = slots.find(s => s.id === slotId);

  if (!slot) {
    return res.status(404).json({ error: "Slot not found" });
  }

  const now = new Date();
  const start = new Date(slot.startTime);

  // must be >2 hours away
  if (start - now <= 2 * 60 * 60 * 1000) {
    return res.status(409).json({ error: "Cannot leave within 2 hours of slot" });
  }

  // must be signed up first
  if (!slot.members.includes(username)) {
    return res.status(409).json({ error: "Not signed up for this slot" });
  }

  // remove member
  slot.members = slot.members.filter(m => m !== username);

  saveSlots(slots);

  res.json({ message: "Left slot", slot });
});

module.exports = router;
