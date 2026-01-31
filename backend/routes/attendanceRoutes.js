const express = require("express");
const router = express.Router();
const attendanceController = require("../controllers/attendanceController");
const auth = require("../middleware/auth");

// Teacher routes
router.post("/", auth, attendanceController.markAttendance);
router.post("/bulk", auth, attendanceController.bulkSaveAttendance);

// Student route
router.get("/student/:studentId", auth, attendanceController.getAttendanceByStudent);

// Debug route for developer: returns raw attendance docs and counts
router.get('/debug/student/:studentId', auth, attendanceController.debugGetStudentAttendance);

// Temporary unprotected debug route (local development only)
router.get('/debug-public/student/:studentId', attendanceController.debugGetStudentAttendance);

// Get attendance entries for a specific teacher/subject/date (used by MarkAttendance UI)
router.get('/by-date', auth, attendanceController.getAttendanceByTeacherDate);

module.exports = router;







