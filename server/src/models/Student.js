const mongoose = require('mongoose')

const studentSchema = new mongoose.Schema(
  {
    tutor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    class: { type: String, required: true, trim: true, maxlength: 50 },
    monthlyFee: { type: Number, required: true, min: 0 },
    guardianPhone: { type: String, required: true, trim: true, maxlength: 25 },
  },
  { timestamps: true },
)

module.exports =
  mongoose.models.Student || mongoose.model('Student', studentSchema)
