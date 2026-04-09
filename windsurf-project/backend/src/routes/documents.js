const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const Joi = require('joi');
const Document = require('../models/Document');
const Application = require('../models/Application');
const DocumentProcessor = require('../utils/documentProcessor');
const { auth, checkPermission } = require('../middleware/auth');

const router = express.Router();
const documentProcessor = new DocumentProcessor();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads');
    try {
      await fs.mkdir(uploadDir, { recursive: true });
      cb(null, uploadDir);
    } catch (error) {
      cb(error);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + '-' + uniqueSuffix + ext);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    'application/pdf',
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/tiff',
    'image/bmp',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only PDF, image, and Word documents are allowed.'), false);
  }
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: fileFilter
});

// Validation schemas
const uploadSchema = Joi.object({
  applicationId: Joi.string().required(),
  documentType: Joi.string().valid(
    'identity_proof',
    'income_proof',
    'employment_verification',
    'bank_statement',
    'tax_return',
    'credit_report',
    'collateral_document',
    'business_document',
    'other'
  ).required(),
  tags: Joi.array().items(Joi.string())
});

// @route   POST /api/documents/upload
// @desc    Upload and process a document
// @access  Private
router.post('/upload', auth, checkPermission('view_applications'), upload.single('document'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const { error, value } = uploadSchema.validate(req.body);
    if (error) {
      // Clean up uploaded file if validation fails
      await fs.unlink(req.file.path);
      return res.status(400).json({ 
        error: 'Validation error', 
        details: error.details[0].message 
      });
    }

    const { applicationId, documentType, tags } = value;

    // Verify application exists
    const application = await Application.findById(applicationId);
    if (!application) {
      await fs.unlink(req.file.path);
      return res.status(404).json({ error: 'Application not found' });
    }

    // Create document record
    const document = new Document({
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      path: req.file.path,
      uploadedBy: req.user.id,
      application: applicationId,
      documentType,
      tags: tags || []
    });

    // Process the document asynchronously
    try {
      const extractedData = await documentProcessor.processDocument(req.file.path, req.file.mimetype);
      document.extractedData = extractedData;
      document.isProcessed = true;
      
      // Auto-verify if confidence is high
      if (extractedData.confidence >= 0.8) {
        document.verificationStatus = 'verified';
      } else if (extractedData.confidence >= 0.6) {
        document.verificationStatus = 'manual_review_required';
      }
    } catch (processingError) {
      document.processingErrors = [processingError.message];
      document.verificationStatus = 'manual_review_required';
    }

    await document.save();

    // Update application with document reference
    application.documents.push(document._id);
    await application.save();

    res.status(201).json({
      message: 'Document uploaded and processed successfully',
      document: {
        id: document._id,
        filename: document.filename,
        originalName: document.originalName,
        documentType: document.documentType,
        size: document.size,
        isProcessed: document.isProcessed,
        verificationStatus: document.verificationStatus,
        extractedData: document.extractedData,
        uploadedAt: document.createdAt
      }
    });
  } catch (error) {
    console.error('Document upload error:', error);
    
    // Clean up uploaded file if it exists
    if (req.file && req.file.path) {
      try {
        await fs.unlink(req.file.path);
      } catch (cleanupError) {
        console.error('Cleanup error:', cleanupError);
      }
    }

    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File size too large. Maximum size is 10MB.' });
    }

    res.status(500).json({ error: 'Server error during document upload' });
  }
});

// @route   GET /api/documents/:id
// @desc    Get document details
// @access  Private
router.get('/:id', auth, checkPermission('view_applications'), async (req, res) => {
  try {
    const document = await Document.findById(req.params.id)
      .populate('uploadedBy', 'firstName lastName email')
      .populate('application', 'applicationNumber applicant.firstName applicant.lastName');

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    res.json({
      document: {
        id: document._id,
        filename: document.filename,
        originalName: document.originalName,
        mimeType: document.mimeType,
        size: document.size,
        documentType: document.documentType,
        uploadedBy: document.uploadedBy,
        application: document.application,
        extractedData: document.extractedData,
        verificationStatus: document.verificationStatus,
        verificationNotes: document.verificationNotes,
        isProcessed: document.isProcessed,
        processingErrors: document.processingErrors,
        tags: document.tags,
        uploadedAt: document.createdAt,
        updatedAt: document.updatedAt
      }
    });
  } catch (error) {
    console.error('Get document error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/documents/application/:applicationId
// @desc    Get all documents for an application
// @access  Private
router.get('/application/:applicationId', auth, checkPermission('view_applications'), async (req, res) => {
  try {
    const documents = await Document.find({ application: req.params.applicationId })
      .populate('uploadedBy', 'firstName lastName email')
      .sort({ createdAt: -1 });

    res.json({
      documents: documents.map(doc => ({
        id: doc._id,
        filename: doc.filename,
        originalName: doc.originalName,
        mimeType: doc.mimeType,
        size: doc.size,
        documentType: doc.documentType,
        uploadedBy: doc.uploadedBy,
        verificationStatus: doc.verificationStatus,
        isProcessed: doc.isProcessed,
        tags: doc.tags,
        uploadedAt: doc.createdAt
      }))
    });
  } catch (error) {
    console.error('Get application documents error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   PUT /api/documents/:id/verify
// @desc    Verify document
// @access  Private (Manager or Admin)
router.put('/:id/verify', auth, checkPermission('approve_loans'), async (req, res) => {
  try {
    const { status, notes } = req.body;

    if (!['verified', 'rejected', 'manual_review_required'].includes(status)) {
      return res.status(400).json({ error: 'Invalid verification status' });
    }

    const document = await Document.findById(req.params.id);
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    document.verificationStatus = status;
    document.verificationNotes = notes;
    await document.save();

    res.json({
      message: 'Document verification updated successfully',
      document: {
        id: document._id,
        verificationStatus: document.verificationStatus,
        verificationNotes: document.verificationNotes,
        updatedAt: document.updatedAt
      }
    });
  } catch (error) {
    console.error('Document verification error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   DELETE /api/documents/:id
// @desc    Delete a document
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Check if user can delete this document
    if (document.uploadedBy.toString() !== req.user.id && !['admin', 'manager'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Not authorized to delete this document' });
    }

    // Remove document from application
    await Application.findByIdAndUpdate(
      document.application,
      { $pull: { documents: document._id } }
    );

    // Delete file from filesystem
    try {
      await fs.unlink(document.path);
    } catch (fileError) {
      console.error('File deletion error:', fileError);
    }

    // Delete document record
    await Document.findByIdAndDelete(req.params.id);

    res.json({ message: 'Document deleted successfully' });
  } catch (error) {
    console.error('Document deletion error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/documents/:id/download
// @desc    Download document file
// @access  Private
router.get('/:id/download', auth, checkPermission('view_applications'), async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Check if file exists
    try {
      await fs.access(document.path);
    } catch (error) {
      return res.status(404).json({ error: 'File not found on server' });
    }

    res.download(document.path, document.originalName);
  } catch (error) {
    console.error('Document download error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
