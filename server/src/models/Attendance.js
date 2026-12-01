const mongoose = require('mongoose')

const attendanceSchema = new mongoose.Schema(
  {
    tutor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    date: { type: Date, required: true },
    present: { type: Boolean, required: true },
    topic: { type: String, trim: true, maxlength: 500, default: '' },
    homework: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true },
)

attendanceSchema.index({ student: 1, date: 1 }, { unique: true })

module.exports =
  mongoose.models.Attendance || mongoose.model('Attendance', attendanceSchema)
