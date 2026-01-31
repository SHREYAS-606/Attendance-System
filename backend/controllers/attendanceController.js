const Attendance = require("../models/Attendance");
const User = require("../models/User");

// --------------------- MARK ONE STUDENT ---------------------
exports.markAttendance = async (req, res) => {
  try {
    const { studentId, status, date, subject } = req.body;
    const teacherId = req.user._id;

    if (!studentId || !status || !subject)
      return res.status(400).json({ error: "studentId, status & subject required" });

    // normalize to midnight (Date object) so stored type matches schema
    const recordDate = new Date(date);
    recordDate.setHours(0, 0, 0, 0);

    const existing = await Attendance.findOne({
      studentId,
      teacherId,
      subject,
      date: recordDate,
    });

    if (existing) {
      existing.status = status;
      await existing.save();
      return res.json({ message: "Attendance updated", attendance: existing });
    }

    const newAttendance = await Attendance.create({
      studentId,
      teacherId,
      subject,
      date: recordDate,
      status,
    });

    res.json({ message: "Attendance marked", attendance: newAttendance });
  } catch (err) {
    console.error("markAttendance ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
};

// --------------------- BULK SAVE ---------------------
exports.bulkSaveAttendance = async (req, res) => {
  try {
    const { attendance } = req.body;
    const teacherId = req.user._id;

    if (!Array.isArray(attendance) || attendance.length === 0)
      return res.status(400).json({ error: "Attendance list empty" });

    const validAttendance = attendance.filter(
      (a) => a.studentId && a.status && a.subject
    );

    if (validAttendance.length === 0)
      return res.status(400).json({ error: "No valid attendance entries" });

    const seen = new Set();
    const filteredAttendance = [];
    const skipped = [];

    for (const item of validAttendance) {
      const recordDate = new Date(item.date);
      recordDate.setHours(0, 0, 0, 0); // keep as Date object
      const key = `${item.studentId}-${item.subject}-${recordDate.toISOString()}`;

      if (!seen.has(key)) {
        seen.add(key);
        filteredAttendance.push({ ...item, recordDate });
      } else {
        skipped.push({ ...item, reason: "Duplicate in request" });
      }
    }

    // Convert filteredAttendance into bulkWrite upsert operations
    const bulkOps = filteredAttendance.map((item) => {
      const { studentId, status, subject, recordDate } = item;
      return {
        updateOne: {
          filter: { studentId, teacherId, subject, date: recordDate },
          update: {
            $set: {
              status,
              // ensure required fields are present on upsert
              studentId,
              teacherId,
              subject,
              date: recordDate,
            },
          },
          upsert: true,
        },
      };
    });

    let bulkResult = null;
    try {
      bulkResult = await Attendance.bulkWrite(bulkOps, { ordered: false });
    } catch (err) {
      // bulkWrite may throw if the server is unreachable or other issues
      console.error("bulkWrite ERROR:", err);
    }

    // Build saved entries info from bulkResult if available
    const savedEntries = [];
    if (bulkResult) {
      // bulkResult.upserted contains upserted ids (if any)
      // We don't have direct mapping of which op matched which studentId, so return counts
      savedEntries.push({ insertedCount: bulkResult.insertedCount ?? 0, matchedCount: bulkResult.matchedCount ?? 0, modifiedCount: bulkResult.modifiedCount ?? 0, upsertedCount: (bulkResult.upsertedCount || 0) });
    }

    console.log(`[bulkSaveAttendance] processed=${filteredAttendance.length} saved=${filteredAttendance.length - skipped.length} skipped=${skipped.length}`);
    if (skipped.length > 0) console.warn("[bulkSaveAttendance] skipped entries:", skipped);

    res.json({
      success: true,
      message: "Bulk attendance saved",
      processed: filteredAttendance.length,
      savedCount: bulkResult ? (bulkResult.insertedCount + (bulkResult.matchedCount || 0)) : filteredAttendance.length - skipped.length,
      savedEntries: savedEntries,
      skippedEntries: skipped,
      bulkResult: bulkResult,
    });
  } catch (err) {
    console.error("bulkSave ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
};


// --------------------- GET BY STUDENT ---------------------
exports.getAttendanceByStudent = async (req, res) => {
  try {
    const { studentId } = req.params;

    if (!studentId)
      return res.status(400).json({ error: "studentId required" });

    const data = await Attendance.find({ studentId }).sort({ date: -1 });

    res.json(data);
  } catch (err) {
    console.error("getAttendanceByStudent ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
};

// --------------------- DEBUG: RAW ATTENDANCE FOR A STUDENT ---------------------
exports.debugGetStudentAttendance = async (req, res) => {
  try {
    const { studentId } = req.params;
    if (!studentId) return res.status(400).json({ error: "studentId required" });

    const docs = await Attendance.find({ studentId }).sort({ date: -1 }).lean();
    const counts = {
      total: docs.length,
      present: docs.filter((d) => d.status === "Present").length,
      absent: docs.filter((d) => d.status === "Absent").length,
    };

    return res.json({ success: true, counts, docs });
  } catch (err) {
    console.error("debugGetStudentAttendance ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
};

// --------------------- GET ATTENDANCE FOR TEACHER / SUBJECT / DATE ---------------------
exports.getAttendanceByTeacherDate = async (req, res) => {
  try {
    const teacherId = req.user._id;
    const { date, subject } = req.query;

    if (!date || !subject) return res.status(400).json({ error: 'date and subject query params required' });

    const recordDate = new Date(date);
    recordDate.setHours(0, 0, 0, 0);

    const docs = await Attendance.find({ teacherId, subject, date: recordDate }).lean();
    res.json({ success: true, docs });
  } catch (err) {
    console.error('getAttendanceByTeacherDate ERROR:', err);
    res.status(500).json({ error: 'Server error' });
  }
};



