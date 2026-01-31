const LeaveRequest = require('../models/LeaveRequest');
const User = require('../models/User');

// Student applies for leave
exports.applyLeave = async (req, res) => {
  try {
    const { studentId, fromDate, toDate, reason } = req.body;

    if (!studentId || !fromDate || !toDate || !reason)
      return res.status(400).json({ error: "Missing fields" });

    const student = await User.findById(studentId);
    if (!student) return res.status(404).json({ error: "Student not found" });

    const leave = new LeaveRequest({
      student: studentId,
      fromDate,
      toDate,
      reason,
      status: "pending",
    });

    await leave.save();
    res.json({ message: "Leave applied", leave });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Teacher view – get ALL leave requests
exports.getLeaves = async (req, res) => {
  try {
    const leaves = await LeaveRequest.find()
      .populate("student", "username name _id")  // FIXED (added _id)
      .sort({ appliedAt: -1 });

    res.json(leaves);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Student view – get their own leave requests
exports.getStudentLeaves = async (req, res) => {
  try {
    const { studentId } = req.params;

    const leaves = await LeaveRequest.find({ student: studentId }).sort({
      appliedAt: -1,
    });

    res.json(leaves);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Teacher reviews leave
exports.reviewLeave = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reviewerId } = req.body;

    if (!["approved", "rejected"].includes(status))
      return res.status(400).json({ error: "Invalid status" });

    const leave = await LeaveRequest.findById(id);
    if (!leave) return res.status(404).json({ error: "Leave not found" });

    leave.status = status;
    leave.reviewedBy = reviewerId || null;  // FIXED
    leave.reviewedAt = new Date();

    await leave.save();

    res.json({ message: "Leave updated", leave });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

