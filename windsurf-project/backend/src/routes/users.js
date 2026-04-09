const express = require('express');
const Joi = require('joi');
const User = require('../models/User');
const Application = require('../models/Application');
const { auth, authorize, checkPermission } = require('../middleware/auth');

const router = express.Router();

// Validation schemas
const updateProfileSchema = Joi.object({
  firstName: Joi.string(),
  lastName: Joi.string(),
  phone: Joi.string(),
  department: Joi.string().valid('personal_loans', 'business_loans', 'mortgage', 'auto_loans', 'credit_cards')
});

const createUserSchema = Joi.object({
  firstName: Joi.string().required(),
  lastName: Joi.string().required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  role: Joi.string().valid('loan_officer', 'manager', 'admin').required(),
  department: Joi.string().valid('personal_loans', 'business_loans', 'mortgage', 'auto_loans', 'credit_cards').required(),
  employeeId: Joi.string().required(),
  phone: Joi.string().required()
});

// @route   GET /api/users
// @desc    Get all users (admin only)
// @access  Private (Admin)
router.get('/', auth, authorize('admin'), async (req, res) => {
  try {
    const { page = 1, limit = 10, role, department, search } = req.query;

    const query = {};
    
    if (role) {
      query.role = role;
    }
    
    if (department) {
      query.department = department;
    }
    
    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { employeeId: { $regex: search, $options: 'i' } }
      ];
    }

    const users = await User.find(query)
      .select('-password')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const total = await User.countDocuments(query);

    res.json({
      users,
      pagination: {
        current: page,
        pages: Math.ceil(total / limit),
        total
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/users/profile
// @desc    Get current user profile
// @access  Private
router.get('/profile', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    
    // Get user statistics
    const stats = await getUserStats(req.user.id, req.user.role);
    
    res.json({
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        department: user.department,
        employeeId: user.employeeId,
        phone: user.phone,
        permissions: user.permissions,
        isActive: user.isActive,
        lastLogin: user.lastLogin,
        createdAt: user.createdAt
      },
      stats
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   PUT /api/users/profile
// @desc    Update current user profile
// @access  Private
router.put('/profile', auth, async (req, res) => {
  try {
    const { error, value } = updateProfileSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ 
        error: 'Validation error', 
        details: error.details[0].message 
      });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Update allowed fields
    Object.keys(value).forEach(key => {
      if (value[key] !== undefined) {
        user[key] = value[key];
      }
    });

    await user.save();

    res.json({
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        department: user.department,
        employeeId: user.employeeId,
        phone: user.phone,
        permissions: user.permissions,
        isActive: user.isActive,
        updatedAt: user.updatedAt
      }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/users/officers
// @desc    Get all loan officers (for assignment)
// @access  Private (Manager or Admin)
router.get('/officers', auth, authorize('manager', 'admin'), async (req, res) => {
  try {
    const { department } = req.query;
    
    const query = { 
      role: 'loan_officer', 
      isActive: true 
    };
    
    if (department) {
      query.department = department;
    }

    const officers = await User.find(query)
      .select('firstName lastName email department employeeId')
      .sort({ firstName: 1, lastName: 1 });

    res.json({ officers });
  } catch (error) {
    console.error('Get officers error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/users
// @desc    Create new user (admin only)
// @access  Private (Admin)
router.post('/', auth, authorize('admin'), async (req, res) => {
  try {
    const { error, value } = createUserSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ 
        error: 'Validation error', 
        details: error.details[0].message 
      });
    }

    const { email, employeeId } = value;

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ email }, { employeeId }]
    });

    if (existingUser) {
      return res.status(400).json({ 
        error: 'User with this email or employee ID already exists' 
      });
    }

    // Set default permissions based on role
    switch (value.role) {
      case 'loan_officer':
        value.permissions = ['view_applications'];
        break;
      case 'manager':
        value.permissions = ['view_applications', 'approve_loans', 'reject_loans', 'view_reports'];
        break;
      case 'admin':
        value.permissions = ['view_applications', 'approve_loans', 'reject_loans', 'view_reports', 'manage_users'];
        break;
    }

    const user = new User(value);
    await user.save();

    res.status(201).json({
      message: 'User created successfully',
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        department: user.department,
        employeeId: user.employeeId,
        phone: user.phone,
        permissions: user.permissions,
        isActive: user.isActive,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   PUT /api/users/:id
// @desc    Update user (admin only)
// @access  Private (Admin)
router.put('/:id', auth, authorize('admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const { firstName, lastName, phone, department, role, isActive, permissions } = req.body;

    // Update fields
    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (phone) user.phone = phone;
    if (department) user.department = department;
    if (role) {
      user.role = role;
      // Update permissions based on new role if not explicitly provided
      if (!permissions) {
        switch (role) {
          case 'loan_officer':
            user.permissions = ['view_applications'];
            break;
          case 'manager':
            user.permissions = ['view_applications', 'approve_loans', 'reject_loans', 'view_reports'];
            break;
          case 'admin':
            user.permissions = ['view_applications', 'approve_loans', 'reject_loans', 'view_reports', 'manage_users'];
            break;
        }
      }
    }
    if (typeof isActive === 'boolean') user.isActive = isActive;
    if (permissions) user.permissions = permissions;

    await user.save();

    res.json({
      message: 'User updated successfully',
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        department: user.department,
        employeeId: user.employeeId,
        phone: user.phone,
        permissions: user.permissions,
        isActive: user.isActive,
        updatedAt: user.updatedAt
      }
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   DELETE /api/users/:id
// @desc    Deactivate user (admin only)
// @access  Private (Admin)
router.delete('/:id', auth, authorize('admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user._id.toString() === req.user.id) {
      return res.status(400).json({ error: 'Cannot deactivate your own account' });
    }

    user.isActive = false;
    await user.save();

    res.json({ message: 'User deactivated successfully' });
  } catch (error) {
    console.error('Deactivate user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/users/:id/stats
// @desc    Get user statistics
// @access  Private
router.get('/:id/stats', auth, async (req, res) => {
  try {
    // Users can only view their own stats unless they're admin or manager
    if (req.params.id !== req.user.id && !['admin', 'manager'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const stats = await getUserStats(req.params.id, req.user.role);
    res.json({ stats });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Helper function to get user statistics
async function getUserStats(userId, userRole) {
  const stats = {
    totalApplications: 0,
    pendingApplications: 0,
    approvedApplications: 0,
    rejectedApplications: 0,
    underReviewApplications: 0,
    totalLoanAmount: 0,
    averageProcessingTime: 0
  };

  if (userRole === 'loan_officer') {
    // Officer-specific stats
    const applications = await Application.find({ assignedOfficer: userId });
    
    stats.totalApplications = applications.length;
    stats.pendingApplications = applications.filter(app => app.status === 'pending').length;
    stats.approvedApplications = applications.filter(app => app.status === 'approved').length;
    stats.rejectedApplications = applications.filter(app => app.status === 'rejected').length;
    stats.underReviewApplications = applications.filter(app => app.status === 'under_review').length;
    
    // Calculate total approved loan amount
    const approvedApps = applications.filter(app => app.status === 'approved' && app.decision);
    stats.totalLoanAmount = approvedApps.reduce((sum, app) => sum + (app.decision.approvedAmount || 0), 0);
    
    // Calculate average processing time (in days)
    const processedApps = applications.filter(app => 
      (app.status === 'approved' || app.status === 'rejected') && app.decision
    );
    
    if (processedApps.length > 0) {
      const totalProcessingTime = processedApps.reduce((sum, app) => {
        const processingTime = (app.decision.decidedAt - app.createdAt) / (1000 * 60 * 60 * 24);
        return sum + processingTime;
      }, 0);
      stats.averageProcessingTime = totalProcessingTime / processedApps.length;
    }
  } else if (userRole === 'manager' || userRole === 'admin') {
    // Manager/Admin stats - overview of all applications
    const applications = await Application.find();
    
    stats.totalApplications = applications.length;
    stats.pendingApplications = applications.filter(app => app.status === 'pending').length;
    stats.approvedApplications = applications.filter(app => app.status === 'approved').length;
    stats.rejectedApplications = applications.filter(app => app.status === 'rejected').length;
    stats.underReviewApplications = applications.filter(app => app.status === 'under_review').length;
    
    // Calculate total approved loan amount
    const approvedApps = applications.filter(app => app.status === 'approved' && app.decision);
    stats.totalLoanAmount = approvedApps.reduce((sum, app) => sum + (app.decision.approvedAmount || 0), 0);
    
    // Calculate average processing time
    const processedApps = applications.filter(app => 
      (app.status === 'approved' || app.status === 'rejected') && app.decision
    );
    
    if (processedApps.length > 0) {
      const totalProcessingTime = processedApps.reduce((sum, app) => {
        const processingTime = (app.decision.decidedAt - app.createdAt) / (1000 * 60 * 60 * 24);
        return sum + processingTime;
      }, 0);
      stats.averageProcessingTime = totalProcessingTime / processedApps.length;
    }
  }

  return stats;
}

module.exports = router;
