const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  filename: {
    type: String,
    required: true
  },
  originalName: {
    type: String,
    required: true
  },
  mimeType: {
    type: String,
    required: true
  },
  size: {
    type: Number,
    required: true
  },
  path: {
    type: String,
    required: true
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  application: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Application',
    required: true
  },
  documentType: {
    type: String,
    required: true,
    enum: [
      'identity_proof',
      'income_proof',
      'employment_verification',
      'bank_statement',
      'tax_return',
      'credit_report',
      'collateral_document',
      'business_document',
      'other'
    ]
  },
  extractedData: {
    text: String,
    fields: {
      fullName: String,
      address: String,
      phoneNumber: String,
      email: String,
      ssn: String,
      employerName: String,
      income: Number,
      accountNumber: String,
      documentNumber: String,
      issueDate: Date,
      expiryDate: Date
    },
    confidence: Number
  },
  verificationStatus: {
    type: String,
    enum: ['pending', 'verified', 'rejected', 'manual_review_required'],
    default: 'pending'
  },
  verificationNotes: String,
  isProcessed: {
    type: Boolean,
    default: false
  },
  processingErrors: [String],
  tags: [String],
  version: {
    type: Number,
    default: 1
  }
}, {
  timestamps: true
});

// Index for efficient queries
documentSchema.index({ application: 1, documentType: 1 });
documentSchema.index({ uploadedBy: 1 });
documentSchema.index({ verificationStatus: 1 });

module.exports = mongoose.model('Document', documentSchema);
