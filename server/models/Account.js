const mongoose = require('mongoose');

const accountSchema = new mongoose.Schema(
  {
    accountNumber: { type: String, required: true, unique: true },
    holderName: {
      type: String,
      required: [true, 'Holder name is required'],
      trim: true,
      minlength: [2, 'Holder name must be at least 2 characters'],
      maxlength: [60, 'Holder name must be at most 60 characters'],
    },
    // Whole rupees only, so there are no decimal rounding errors.
    balance: {
      type: Number,
      required: [true, 'Opening balance is required'],
      min: [0, 'Balance cannot be negative'],
      validate: {
        validator: Number.isSafeInteger,
        message: 'Balance must be a whole number',
      },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Account', accountSchema);
