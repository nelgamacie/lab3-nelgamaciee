const express = require("express");
const router = express.Router();

const {
  getAllCourses,
  saveCourses,
  getAllSheets,
  saveSheets,
  getAllSlots,
  saveSlots
} = require("../models/dataModels");

const User = require("../models/user");


// -----------------------------------------------------------------------------
// Only TA and Admin should reach these routes.
// -----------------------------------------------------------------------------

// -----------------------------------------------------------------------------
// GET /api/secure/course
// Get all courses
// -----------------------------------------------------------------------------
router.get("/course", (req, res) => {
  const courses = getAllCourses();
  const sheets = getAllSheets();
  
  // Include whether each course has sheets
  const coursesWithInfo = courses.map(course => ({
    ...course,
    hasSheets: sheets.some(s => s.courseId === course.id)
  }));
  
  res.json(coursesWithInfo);
});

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
  
// -----------------------------------------------------------------------------
// POST /api/secure/course/:id/sheet
// Create a signup sheet for a course
//
// Required fields:
// - assignmentName
// -----------------------------------------------------------------------------
router.post("/course/:id/sheet", (req, res) => {
    const courseId = Number(req.params.id);
    const { assignmentName } = req.body;
  
    if (!assignmentName) {
      return res.status(400).json({ error: "Missing assignmentName" });
    }
  
    const courses = getAllCourses();
    const sheets = getAllSheets();
  
    const course = courses.find(c => c.id === courseId);
    if (!course) {
      return res.status(404).json({ error: "Course not found" });
    }
  
    const duplicate = sheets.find(
      s => s.courseId === courseId && s.assignmentName === assignmentName
    );
  
    if (duplicate) {
      return res.status(409).json({ error: "Signup sheet already exists" });
    }
  
    const newSheet = {
      id: Date.now(),
      courseId,
      assignmentName
    };
  
    sheets.push(newSheet);
    saveSheets(sheets);
  
    res.json({ message: "Signup sheet created", sheet: newSheet });
  });

// -----------------------------------------------------------------------------
// DELETE /api/secure/course/:id/sheet/:sheetId
// Delete a signup sheet if and only if all slots are empty
// -----------------------------------------------------------------------------
router.delete("/course/:id/sheet/:sheetId", (req, res) => {
    const courseId = Number(req.params.id);
    const sheetId = Number(req.params.sheetId);
  
    const courses = getAllCourses();
    const sheets = getAllSheets();
    const slots = getAllSlots();
  
    const course = courses.find(c => c.id === courseId);
    if (!course) {
      return res.status(404).json({ error: "Course not found" });
    }
  
    const sheet = sheets.find(s => s.id === sheetId);
    if (!sheet) {
      return res.status(404).json({ error: "Signup sheet not found" });
    }
  
    const sheetSlots = slots.filter(s => s.sheetId === sheetId);
    const hasSignups = sheetSlots.some(s => (s.members || []).length > 0);
  
    if (hasSignups) {
      return res.status(409).json({
        error: "Cannot delete sheet with slots containing signups"
      });
    }
  
    const updatedSheets = sheets.filter(s => s.id !== sheetId);
    saveSheets(updatedSheets);
  
    res.json({ message: "Signup sheet deleted" });
  });
    // -----------------------------------------------------------------------------
// GET /api/secure/course/:id/sheets
// Return the course and all signup sheets for that course
// -----------------------------------------------------------------------------
router.get("/course/:id/sheets", (req, res) => {
  const courseId = Number(req.params.id);

  const courses = getAllCourses();
  const sheets = getAllSheets();

  const course = courses.find(c => c.id === courseId);
  if (!course) {
    return res.status(404).json({ error: "Course not found" });
  }

  const courseSheets = sheets.filter(s => s.courseId === courseId);

  res.json({
    course,
    sheets: courseSheets
  });
});

router.get("/slot-list", (req, res) => {
  const slots = getAllSlots();
  res.json({ slots });
});

// -----------------------------------------------------------------------------
// POST /api/secure/sheet/:sheetId/slot
// Add a slot to a signup sheet
//
// Required fields:
// - startTime (ISO string)
// - endTime (ISO string)
// - maxMembers (integer > 0)
// -----------------------------------------------------------------------------
router.post("/sheet/:sheetId/slot", (req, res) => {
    const sheetId = Number(req.params.sheetId);
    const { startTime, endTime, maxMembers } = req.body;
  
    if (!startTime || !endTime || !maxMembers) {
      return res.status(400).json({ error: "Missing slot fields" });
    }
  
    const sheets = getAllSheets();
    const slots = getAllSlots();
  
    const sheet = sheets.find(s => s.id === sheetId);
    if (!sheet) {
      return res.status(404).json({ error: "Sheet not found" });
    }
  
    const newStart = new Date(startTime);
    const newEnd = new Date(endTime);
  
    if (newStart >= newEnd) {
      return res.status(400).json({ error: "Invalid time range" });
    }
  
    // Check overlaps
    const sheetSlots = slots.filter(s => s.sheetId === sheetId);
    const overlap = sheetSlots.some(s => {
      const sStart = new Date(s.startTime);
      const sEnd = new Date(s.endTime);
      return newStart < sEnd && newEnd > sStart;
    });
  
    if (overlap) {
      return res.status(409).json({ error: "Slot overlaps existing slot" });
    }
  
    const newSlot = {
      id: Date.now(),
      sheetId,
      startTime,
      endTime,
      maxMembers,
      members: []
    };
  
    slots.push(newSlot);
    saveSlots(slots);
  
    res.json({ message: "Slot added", slot: newSlot });
  });

  
// -----------------------------------------------------------------------------
// PUT /api/secure/slot/:slotId
// Modify a slot
// -----------------------------------------------------------------------------
router.put("/slot/:slotId", (req, res) => {
    const slotId = Number(req.params.slotId);
    const { startTime, endTime, maxMembers } = req.body;
  
    const slots = getAllSlots();
    const sheets = getAllSheets();
  
    const slot = slots.find(s => s.id === slotId);
    if (!slot) {
      return res.status(404).json({ error: "Slot not found" });
    }
  
    const sheetSlots = slots.filter(s => s.sheetId === slot.sheetId && s.id !== slotId);
  
    const newStart = new Date(startTime);
    const newEnd = new Date(endTime);
  
    if (newStart >= newEnd) {
      return res.status(400).json({ error: "Invalid time range" });
    }
  
    // Check overlaps
    const overlap = sheetSlots.some(s => {
      const sStart = new Date(s.startTime);
      const sEnd = new Date(s.endTime);
      return newStart < sEnd && newEnd > sStart;
    });
  
    if (overlap) {
      return res.status(409).json({ error: "Slot overlaps another slot" });
    }
  
    // Check maxMembers constraint
    if (maxMembers < slot.members.length) {
      return res.status(409).json({
        error: "maxMembers cannot be less than current signups"
      });
    }
  
    slot.startTime = startTime;
    slot.endTime = endTime;
    slot.maxMembers = maxMembers;
  
    saveSlots(slots);
  
    res.json({ message: "Slot updated", slot });
  });

  

// -----------------------------------------------------------------------------
// DELETE /api/secure/slot/:slotId
// Delete a slot only if it is empty
// -----------------------------------------------------------------------------
router.delete("/slot/:slotId", (req, res) => {
    const slotId = Number(req.params.slotId);
  
    const slots = getAllSlots();
    const slot = slots.find(s => s.id === slotId);
  
    if (!slot) {
      return res.status(404).json({ error: "Slot not found" });
    }
  
    if ((slot.members || []).length > 0) {
      return res.status(409).json({
        error: "Cannot delete slot with existing signups"
      });
    }
  
    const updatedSlots = slots.filter(s => s.id !== slotId);
    saveSlots(updatedSlots);
  
    res.json({ message: "Slot deleted" });
  });
  
// -----------------------------------------------------------------------------
// GET /api/secure/sheet/:sheetId/slots
// Return all slots for a given signup sheet
// -----------------------------------------------------------------------------
router.get("/sheet/:sheetId/slots", (req, res) => {
  const sheetId = Number(req.params.sheetId);

  const sheets = getAllSheets();
  const slots = getAllSlots();

  const sheet = sheets.find(s => s.id === sheetId);
  if (!sheet) {
    return res.status(404).json({ error: "Sheet not found" });
  }

  const sheetSlots = slots.filter(s => s.sheetId === sheetId);

  res.json({
    sheet,
    slots: sheetSlots
  });
});

  // -----------------------------------------------------------------------------
// GET /api/secure/grading/current
// Finds the current slot based on the current time.
// If no active slot exists, returns the next upcoming slot.
// -----------------------------------------------------------------------------
router.get("/grading/current", (req, res) => {
    const now = new Date();
  
    const slots = getAllSlots();
    const sheets = getAllSheets();
    const courses = getAllCourses();
  
    if (slots.length === 0) {
      return res.json({ message: "No slots available" });
    }
  
    // Find active slot
    let currentSlot = slots.find(s => {
      const start = new Date(s.startTime);
      const end = new Date(s.endTime);
      return now >= start && now <= end;
    });
  
    // If none active, pick next upcoming
    if (!currentSlot) {
      const upcoming = slots
        .filter(s => new Date(s.startTime) > now)
        .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
      if (upcoming.length > 0) {
        currentSlot = upcoming[0];
      } else {
        // Otherwise, use the last slot
        currentSlot = slots[slots.length - 1];
      }
    }
  
    const sheet = sheets.find(s => s.id === currentSlot.sheetId);
  
    res.json({
      slot: currentSlot,
      sheet
    });
  });

  
  // -----------------------------------------------------------------------------
// GET /api/secure/grading/slot/:slotId/next
// Returns the next slot in chronological order
// -----------------------------------------------------------------------------
router.get("/grading/slot/:slotId/next", (req, res) => {
    const slotId = Number(req.params.slotId);
  
    const slots = getAllSlots().sort(
      (a, b) => new Date(a.startTime) - new Date(b.startTime)
    );
  
    const index = slots.findIndex(s => s.id === slotId);
    if (index < 0 || index === slots.length - 1) {
      return res.json({ message: "No next slot" });
    }
  
    res.json({ slot: slots[index + 1] });
  });
  
  
  // -----------------------------------------------------------------------------
  // GET /api/secure/grading/slot/:slotId/previous
  // Returns the previous slot in chronological order
  // -----------------------------------------------------------------------------
  router.get("/grading/slot/:slotId/previous", (req, res) => {
    const slotId = Number(req.params.slotId);
  
    const slots = getAllSlots().sort(
      (a, b) => new Date(a.startTime) - new Date(b.startTime)
    );
  
    const index = slots.findIndex(s => s.id === slotId);
    if (index <= 0) {
      return res.json({ message: "No previous slot" });
    }
  
    res.json({ slot: slots[index - 1] });
  });

  // -----------------------------------------------------------------------------
// POST /api/secure/grade/:slotId/:username
// Apply or modify a grade for a student in a slot
// -----------------------------------------------------------------------------
router.post("/grade/:slotId/:username", (req, res) => {
    const slotId = Number(req.params.slotId);
    const username = req.params.username;
  
    const { mark, bonus, penalty, comment } = req.body;
    const grader = req.user.username;
  
    const slots = getAllSlots();
    const slot = slots.find(s => s.id === slotId);
  
    if (!slot) {
      return res.status(404).json({ error: "Slot not found" });
    }
  
    if (!slot.members.includes(username)) {
      return res.status(400).json({ error: "User is not signed up for this slot" });
    }
  
    if (!slot.grades) slot.grades = [];
  
    let existing = slot.grades.find(g => g.username === username);
  
    if (existing) {
      // Modification requires comment
      if (!comment || comment.trim() === "") {
        return res.status(400).json({
          error: "Comment required to modify existing grade"
        });
      }
  
      existing.mark = mark;
      existing.bonus = bonus;
      existing.penalty = penalty;
      existing.comment = existing.comment + " | " + comment;
      existing.gradedBy = grader;
      existing.gradedAt = new Date().toISOString();
    } else {
      // New grade
      if (!comment || comment.trim() === "") {
        return res.status(400).json({
          error: "Comment required for new grade"
        });
      }
  
      slot.grades.push({
        username,
        mark,
        bonus,
        penalty,
        comment,
        gradedBy: grader,
        gradedAt: new Date().toISOString()
      });
    }
  
    saveSlots(slots);
  
    res.json({ message: "Grade saved", slot });
  });

  
// -----------------------------------------------------------------------------
// GET /api/secure/grade/:slotId/:username/history
// Shows the most recent grade entry with its metadata
// -----------------------------------------------------------------------------
router.get("/grade/:slotId/:username/history", (req, res) => {
    const slotId = Number(req.params.slotId);
    const username = req.params.username;
  
    const slots = getAllSlots();
    const slot = slots.find(s => s.id === slotId);
  
    if (!slot) {
      return res.status(404).json({ error: "Slot not found" });
    }
  
    if (!slot.grades) {
      return res.json({ message: "No grades available" });
    }
  
    const grade = slot.grades.find(g => g.username === username);
  
    if (!grade) {
      return res.json({ message: "No grade recorded" });
    }
  
    res.json({
      gradedBy: grade.gradedBy,
      gradedAt: grade.gradedAt,
      comment: grade.comment
    });
  });
  