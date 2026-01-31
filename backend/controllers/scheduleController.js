const Schedule = require('../models/Schedule');
exports.createSchedule = async (req, res) => {
  try { const s = new Schedule(req.body); await s.save(); res.json({ message: 'Schedule created', schedule: s }); }
  catch (err) { res.status(500).json({ error: err.message }); }
};
exports.getAllSchedules = async (req, res) => {
  try { const schedules = await Schedule.find().populate('teacher', 'username name'); res.json(schedules); }
  catch (err) { res.status(500).json({ error: err.message }); }
};