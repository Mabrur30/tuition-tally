const mongoose = require('mongoose')

const paymentSchema = new mongoose.Schema(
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
    amount: { type: Number, required: true, min: Number.MIN_VALUE },
    date: { type: Date, required: true },
    month: {
      type: String,
      required: true,
      match: /^\d{4}-(0[1-9]|1[0-2])$/,
    },
    note: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true },
)

module.exports =
  mongoose.models.Payment || mongoose.model('Payment', paymentSchema)
