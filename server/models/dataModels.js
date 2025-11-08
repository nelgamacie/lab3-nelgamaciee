const { readJson, writeJson } = require("server/utils/fileDb.js");

// -----------------------------------------------------------------------------
// FILE NAMES
// -----------------------------------------------------------------------------
const COURSE_FILE = "courses.json";
const SHEET_FILE = "sheets.json";
const SLOT_FILE = "slots.json";

// -----------------------------------------------------------------------------
// COURSE HELPERS
// -----------------------------------------------------------------------------
function getAllCourses() {
  return readJson(COURSE_FILE);
}

function saveCourses(courses) {
  writeJson(COURSE_FILE, courses);
}

function findCourseById(id) {
  return getAllCourses().find(c => c.id === id);
}

function findCourseByTermSection(termCode, section) {
  return getAllCourses().find(
    c => c.termCode === termCode && c.section === section
  );
}

function createCourse({ termCode, name, section }) {
  const courses = getAllCourses();

  const newCourse = {
    id: Date.now(),
    termCode,
    name,
    section,
    members: [],
    sheets: []
  };

  courses.push(newCourse);
  saveCourses(courses);

  return newCourse;
}

function updateCourse(updated) {
  const courses = getAllCourses();
  const i = courses.findIndex(c => c.id === updated.id);
  if (i !== -1) {
    courses[i] = updated;
    saveCourses(courses);
  }
}

function deleteCourse(id) {
  const courses = getAllCourses();
  saveCourses(courses.filter(c => c.id !== id));
}

// -----------------------------------------------------------------------------
// SHEET HELPERS
// -----------------------------------------------------------------------------
function getAllSheets() {
  return readJson(SHEET_FILE);
}

function saveSheets(sheets) {
  writeJson(SHEET_FILE, sheets);
}

function findSheetById(id) {
  return getAllSheets().find(s => s.id === id);
}

function findSheetByAssignment(courseId, assignmentName) {
  return getAllSheets().find(
    s => s.courseId === courseId && s.assignmentName === assignmentName
  );
}

function createSheet({ courseId, assignmentName }) {
  const sheets = getAllSheets();

  const newSheet = {
    id: Date.now(),
    courseId,
    assignmentName,
    slots: []
  };

  sheets.push(newSheet);
  saveSheets(sheets);

  return newSheet;
}

function updateSheet(updated) {
  const sheets = getAllSheets();
  const i = sheets.findIndex(s => s.id === updated.id);
  if (i !== -1) {
    sheets[i] = updated;
    saveSheets(sheets);
  }
}

function deleteSheet(id) {
  const sheets = getAllSheets();
  saveSheets(sheets.filter(s => s.id !== id));
}

// -----------------------------------------------------------------------------
// SLOT HELPERS
// -----------------------------------------------------------------------------
function getAllSlots() {
  return readJson(SLOT_FILE);
}

function saveSlots(slots) {
  writeJson(SLOT_FILE, slots);
}

function findSlotById(id) {
  return getAllSlots().find(s => s.id === id);
}

function findOverlappingSlot(sheetId, start, end) {
  return getAllSlots().find(s =>
    s.sheetId === sheetId &&
    !(
      end <= s.startTime ||
      start >= s.endTime
    )
  );
}

function createSlot({ sheetId, startTime, endTime, maxMembers }) {
  const slots = getAllSlots();

  const newSlot = {
    id: Date.now(),
    sheetId,
    startTime,
    endTime,
    maxMembers,
    signups: [],
    gradeEntries: []
  };

  slots.push(newSlot);
  saveSlots(slots);

  return newSlot;
}

function updateSlot(updated) {
  const slots = getAllSlots();
  const i = slots.findIndex(s => s.id === updated.id);
  if (i !== -1) {
    slots[i] = updated;
    saveSlots(slots);
  }
}

function deleteSlot(id) {
  const slots = getAllSlots();
  saveSlots(slots.filter(s => s.id !== id));
}

module.exports = {
  // Courses
  getAllCourses,
  saveCourses,
  findCourseById,
  findCourseByTermSection,
  createCourse,
  updateCourse,
  deleteCourse,

  // Sheets
  getAllSheets,
  saveSheets,
  findSheetById,
  findSheetByAssignment,
  createSheet,
  updateSheet,
  deleteSheet,

  // Slots
  getAllSlots,
  saveSlots,
  findSlotById,
  findOverlappingSlot,
  createSlot,
  updateSlot,
  deleteSlot
};
