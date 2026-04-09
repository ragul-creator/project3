const express = require('express');
const Joi = require('joi');
const Application = require('../models/Application');
const User = require('../models/User');
const Document = require('../models/Document');
const { auth, authorize, checkPermission } = require('../middleware/auth');

const router = express.Router();

// Validation schemas
const createApplicationSchema = Joi.object({
  applicant: Joi.object({
    firstName: Joi.string().required(),
    lastName: Joi.string().required(),
    email: Joi.string().email().required(),
    phone: Joi.string().required(),
    dateOfBirth: Joi.date().required(),
    ssn: Joi.string().required(),
    address: Joi.object({
      street: Joi.string().required(),
      city: Joi.string().required(),
      state: Joi.string().required(),
      zipCode: Joi.string().required(),
      country: Joi.string().default('USA')
    }).required()
  }).required(),
  loanDetails: Joi.object({
    type: Joi.string().valid('personal', 'business', 'mortgage', 'auto', 'credit_card').required(),
    amount: Joi.number().min(1000).required(),
    term: Joi.number().min(1).required(),
    purpose: Joi.string().required()
  }).required(),
  financialInfo: Joi.object({
    annualIncome: Joi.number().min(0).required(),
    employmentStatus: Joi.string().valid('employed', 'self-employed', 'unemployed', 'retired', 'student').required(),
    employerName: Joi.string(),
    employmentDuration: Joi.number().min(0),
    monthlyExpenses: Joi.number().min(0),
    existingDebts: Joi.number().min(0),
    creditScore: Joi.number().min(300).max(850)
  }).required()
});

const updateStatusSchema = Joi.object({
  status: Joi.string().valid('pending', 'under_review', 'approved', 'rejected', 'requires_more_info').required(),
  notes: Joi.string()
});

const decisionSchema = Joi.object({
  approvedAmount: Joi.number().min(0),
  approvedInterestRate: Joi.number().min(0),
  approvedTerm: Joi.number().min(1),
  conditions: Joi.array().items(Joi.string()),
  rejectionReason: Joi.string()
});

// @route   GET /api/applications
// @desc    Get all applications with filtering and pagination
// @access  Private
router.get('/', auth, checkPermission('view_applications'), async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      type,
      assignedOfficer,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Build query
    const query = {};
    
    if (status) {
      query.status = status;
    }
    
    if (type) {
      query['loanDetails.type'] = type;
    }
    
    if (assignedOfficer) {
      query.assignedOfficer = assignedOfficer;
    }
    
    if (search) {
      query.$or = [
        { 'applicant.firstName': { $regex: search, $options: 'i' } },
        { 'applicant.lastName': { $regex: search, $options: 'i' } },
        { 'applicant.email': { $regex: search, $options: 'i' } },
        { applicationNumber: { $regex: search, $options: 'i' } }
      ];
    }

    // If not admin or manager, only show assigned applications
    if (!['admin', 'manager'].includes(req.user.role)) {
      query.assignedOfficer = req.user.id;
    }

    // Sort options
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const applications = await Application.find(query)
      .populate('assignedOfficer', 'firstName lastName email')
      .populate('documents')
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Application.countDocuments(query);

    res.json({
      applications,
      pagination: {
        current: page,
        pages: Math.ceil(total / limit),
        total
      }
    });
  } catch (error) {
    console.error('Get applications error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/applications/:id
// @desc    Get single application with full details
// @access  Private
router.get('/:id', auth, checkPermission('view_applications'), async (req, res) => {
  try {
    const application = await Application.findById(req.params.id)
      .populate('assignedOfficer', 'firstName lastName email department')
      .populate('documents')
      .populate('notes.author', 'firstName lastName');

    if (!application) {
      return res.status(404).json({ error: 'Application not found' });
    }

    // Check access permissions
    if (!['admin', 'manager'].includes(req.user.role) && 
        application.assignedOfficer._id.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({ application });
  } catch (error) {
    console.error('Get application error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/applications
// @desc    Create new loan application
// @access  Private
router.post('/', auth, checkPermission('view_applications'), async (req, res) => {
  try {
    const { error, value } = createApplicationSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ 
        error: 'Validation error', 
        details: error.details[0].message 
      });
    }

    // Check for duplicate application (same email within last 30 days)
    const existingApplication = await Application.findOne({
      'applicant.email': value.applicant.email,
      createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
    });

    if (existingApplication) {
      return res.status(400).json({ 
        error: 'An application with this email already exists within the last 30 days' 
      });
    }

    // Auto-assign to loan officer if not specified
    if (!['admin', 'manager'].includes(req.user.role)) {
      value.assignedOfficer = req.user.id;
    } else {
      // Assign to the loan officer with the fewest applications
      const officer = await User.findOne({ 
        role: 'loan_officer', 
        isActive: true,
        department: getDepartmentForLoanType(value.loanDetails.type)
      }).sort({ 'assignedApplications': 1 });

      if (officer) {
        value.assignedOfficer = officer._id;
      }
    }

    const application = new Application(value);
    
    // Calculate risk assessment
    application.calculateRiskAssessment();
    
    await application.save();

    // Auto-update status based on risk assessment
    if (application.riskAssessment.riskLevel === 'low' && application.riskAssessment.confidence >= 80) {
      application.status = 'under_review';
    }

    await application.save();

    const populatedApplication = await Application.findById(application._id)
      .populate('assignedOfficer', 'firstName lastName email');

    res.status(201).json({
      message: 'Application created successfully',
      application: populatedApplication
    });
  } catch (error) {
    console.error('Create application error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   PUT /api/applications/:id/status
// @desc    Update application status
// @access  Private
router.put('/:id/status', auth, checkPermission('approve_loans'), async (req, res) => {
  try {
    const { error, value } = updateStatusSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ 
        error: 'Validation error', 
        details: error.details[0].message 
      });
    }

    const application = await Application.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ error: 'Application not found' });
    }

    // Check permissions
    if (!['admin', 'manager'].includes(req.user.role) && 
        application.assignedOfficer.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const oldStatus = application.status;
    application.status = value.status;

    // Add note if provided
    if (value.notes) {
      application.notes.push({
        content: value.notes,
        author: req.user.id
      });
    }

    await application.save();

    res.json({
      message: 'Application status updated successfully',
      application: {
        id: application._id,
        status: application.status,
        updatedAt: application.updatedAt
      }
    });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/applications/:id/decision
// @desc    Make final decision on application
// @access  Private (Manager or Admin)
router.post('/:id/decision', auth, authorize('manager', 'admin'), async (req, res) => {
  try {
    const { error, value } = decisionSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ 
        error: 'Validation error', 
        details: error.details[0].message 
      });
    }

    const application = await Application.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ error: 'Application not found' });
    }

    if (application.status === 'approved' || application.status === 'rejected') {
      return res.status(400).json({ error: 'Application already decided' });
    }

    // Determine if approved or rejected based on provided data
    const isApproved = value.approvedAmount && value.approvedAmount > 0;
    
    application.decision = {
      approvedAmount: value.approvedAmount,
      approvedInterestRate: value.approvedInterestRate,
      approvedTerm: value.approvedTerm,
      conditions: value.conditions || [],
      rejectionReason: value.rejectionReason,
      decidedBy: req.user.id,
      decidedAt: new Date()
    };

    application.status = isApproved ? 'approved' : 'rejected';

    // Add decision note
    const decisionText = isApproved 
      ? `Loan approved for $${value.approvedAmount.toLocaleString()}`
      : `Loan rejected: ${value.rejectionReason}`;
    
    application.notes.push({
      content: decisionText,
      author: req.user.id
    });

    await application.save();

    res.json({
      message: `Application ${isApproved ? 'approved' : 'rejected'} successfully`,
      application: {
        id: application._id,
        status: application.status,
        decision: application.decision,
        updatedAt: application.updatedAt
      }
    });
  } catch (error) {
    console.error('Decision error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/applications/:id/notes
// @desc    Add note to application
// @access  Private
router.post('/:id/notes', auth, checkPermission('view_applications'), async (req, res) => {
  try {
    const { content } = req.body;
    
    if (!content || content.trim().length === 0) {
      return res.status(400).json({ error: 'Note content is required' });
    }

    const application = await Application.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ error: 'Application not found' });
    }

    // Check access
    if (!['admin', 'manager'].includes(req.user.role) && 
        application.assignedOfficer.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    application.notes.push({
      content: content.trim(),
      author: req.user.id
    });

    await application.save();

    const populatedNote = await Application.findById(req.params.id)
      .populate('notes.author', 'firstName lastName')
      .select('notes');

    const newNote = populatedNote.notes[populatedNote.notes.length - 1];

    res.status(201).json({
      message: 'Note added successfully',
      note: newNote
    });
  } catch (error) {
    console.error('Add note error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   PUT /api/applications/:id/assign
// @desc    Assign application to different officer
// @access  Private (Manager or Admin)
router.put('/:id/assign', auth, authorize('manager', 'admin'), async (req, res) => {
  try {
    const { officerId } = req.body;
    
    if (!officerId) {
      return res.status(400).json({ error: 'Officer ID is required' });
    }

    const application = await Application.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ error: 'Application not found' });
    }

    const officer = await User.findById(officerId);
    if (!officer || officer.role !== 'loan_officer' || !officer.isActive) {
      return res.status(400).json({ error: 'Invalid officer assignment' });
    }

    const oldOfficer = application.assignedOfficer;
    application.assignedOfficer = officerId;

    // Add assignment note
    application.notes.push({
      content: `Reassigned from ${oldOfficer.firstName} ${oldOfficer.lastName} to ${officer.firstName} ${officer.lastName}`,
      author: req.user.id
    });

    await application.save();

    res.json({
      message: 'Application reassigned successfully',
      application: {
        id: application._id,
        assignedOfficer: {
          id: officer._id,
          firstName: officer.firstName,
          lastName: officer.lastName,
          email: officer.email
        },
        updatedAt: application.updatedAt
      }
    });
  } catch (error) {
    console.error('Assign application error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Helper function to determine department based on loan type
function getDepartmentForLoanType(loanType) {
  const departmentMap = {
    'personal': 'personal_loans',
    'business': 'business_loans',
    'mortgage': 'mortgage',
    'auto': 'auto_loans',
    'credit_card': 'credit_cards'
  };
  return departmentMap[loanType] || 'personal_loans';
}

module.exports = router;
