const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User is required'],
      index: true,
    },
    type: {
      type: String,
      enum: ['subscription', 'tour'],
      default: 'subscription',
      index: true,
    },
    plan: {
      type: String,
      enum: ['basic', 'premium', 'pro'],
      required: [
        function () {
          return this.type === 'subscription';
        },
        'Plan is required for subscription payments',
      ],
    },
    // For tour payments: references the TourRegistration being paid for
    relatedModel: {
      type: String,
      enum: ['TourRegistration'],
    },
    relatedId: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'relatedModel',
      index: true,
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: 0,
    },
    currency: {
      type: String,
      default: 'VND',
    },
    gateway: {
      type: String,
      required: true,
      enum: ['vnpay', 'momo', 'stripe'],
    },
    gatewayTransactionId: {
      type: String,
      index: true,
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'expired', 'refunded'],
      default: 'pending',
      index: true,
    },
    paidAt: {
      type: Date,
    },
    expiresAt: {
      type: Date,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

transactionSchema.index({ user: 1, status: 1 });

module.exports = mongoose.model('Transaction', transactionSchema);
