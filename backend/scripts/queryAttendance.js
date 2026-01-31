const mongoose = require('mongoose');
const Attendance = require('../models/Attendance');

const mongoURI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/attendance';
const studentId = process.argv[2];

if (!studentId) {
  console.error('Usage: node queryAttendance.js <studentId>');
  process.exit(1);
}

(async () => {
  try {
    await mongoose.connect(mongoURI, { useNewUrlParser: true, useUnifiedTopology: true });
    const docs = await Attendance.find({ studentId }).sort({ date: -1 }).lean();
    console.log(JSON.stringify(docs, null, 2));
    process.exit(0);
  } catch (err) {
    console.error('Error querying attendance:', err);
    process.exit(1);
  }
})();
