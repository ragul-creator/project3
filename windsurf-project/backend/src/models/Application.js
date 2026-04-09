const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema({
  applicationNumber: {
    type: String,
    required: true,
    unique: true,
    default: function() {
      return 'APP' + Date.now() + Math.random().toString(36).substr(2, 5).toUpperCase();
    }
  },
  applicant: {
    firstName: {
      type: String,
      required: [true, 'Applicant first name is required']
    },
    lastName: {
      type: String,
      required: [true, 'Applicant last name is required']
    },
    email: {
      type: String,
      required: [true, 'Applicant email is required'],
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
    },
    phone: {
      type: String,
      required: [true, 'Applicant phone number is required']
    },
    dateOfBirth: {
      type: Date,
      required: [true, 'Date of birth is required']
    },
    ssn: {
      type: String,
      required: [true, 'SSN is required']
    },
    address: {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: { type: String, default: 'USA' }
    }
  },
  loanDetails: {
    type: {
      type: String,
      required: true,
      enum: ['personal', 'business', 'mortgage', 'auto', 'credit_card']
    },
    amount: {
      type: Number,
      required: [true, 'Loan amount is required'],
      min: [1000, 'Minimum loan amount is $1,000']
    },
    term: {
      type: Number,
      required: [true, 'Loan term is required']
    },
    purpose: {
      type: String,
      required: [true, 'Loan purpose is required']
    },
    interestRate: {
      type: Number,
      default: 0
    }
  },
  financialInfo: {
    annualIncome: {
      type: Number,
      required: [true, 'Annual income is required']
    },
    employmentStatus: {
      type: String,
      required: true,
      enum: ['employed', 'self-employed', 'unemployed', 'retired', 'student']
    },
    employerName: String,
    employmentDuration: Number,
    monthlyExpenses: Number,
    existingDebts: Number,
    creditScore: {
      type: Number,
      min: 300,
      max: 850
    }
  },
  documents: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Document'
  }],
  status: {
    type: String,
    enum: ['pending', 'under_review', 'approved', 'rejected', 'requires_more_info'],
    default: 'pending'
  },
  assignedOfficer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  riskAssessment: {
    creditScore: Number,
    debtToIncomeRatio: Number,
    employmentStability: Number,
    riskLevel: {
      type: String,
      enum: ['low', 'medium', 'high', 'very_high']
    },
    recommendedAction: String,
    confidence: Number
  },
  decision: {
    approvedAmount: Number,
    approvedInterestRate: Number,
    approvedTerm: Number,
    conditions: [String],
    rejectionReason: String,
    decidedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    decidedAt: Date
  },
  notes: [{
    content: String,
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update the updatedAt field before saving
applicationSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Calculate debt-to-income ratio
applicationSchema.methods.calculateDebtToIncomeRatio = function() {
  if (!this.financialInfo.annualIncome || this.financialInfo.annualIncome === 0) {
    return 0;
  }
  const monthlyIncome = this.financialInfo.annualIncome / 12;
  const totalMonthlyDebts = (this.financialInfo.existingDebts || 0) + (this.financialInfo.monthlyExpenses || 0);
  return (totalMonthlyDebts / monthlyIncome) * 100;
};

// Calculate risk assessment
applicationSchema.methods.calculateRiskAssessment = function() {
  const creditScore = this.financialInfo.creditScore || 0;
  const debtToIncomeRatio = this.calculateDebtToIncomeRatio();
  const employmentStability = this.calculateEmploymentStability();
  
  let riskScore = 0;
  
  // Credit score impact (40% weight)
  if (creditScore >= 750) riskScore += 40;
  else if (creditScore >= 700) riskScore += 30;
  else if (creditScore >= 650) riskScore += 20;
  else if (creditScore >= 600) riskScore += 10;
  
  // Debt-to-income ratio impact (35% weight)
  if (debtToIncomeRatio <= 20) riskScore += 35;
  else if (debtToIncomeRatio <= 30) riskScore += 25;
  else if (debtToIncomeRatio <= 40) riskScore += 15;
  else if (debtToIncomeRatio <= 50) riskScore += 5;
  
  // Employment stability impact (25% weight)
  riskScore += employmentStability;
  
  let riskLevel = 'very_high';
  if (riskScore >= 80) riskLevel = 'low';
  else if (riskScore >= 60) riskLevel = 'medium';
  else if (riskScore >= 40) riskLevel = 'high';
  
  this.riskAssessment = {
    creditScore,
    debtToIncomeRatio,
    employmentStability,
    riskLevel,
    confidence: Math.min(riskScore, 100)
  };
  
  return this.riskAssessment;
};

applicationSchema.methods.calculateEmploymentStability = function() {
  let stability = 0;
  
  switch (this.financialInfo.employmentStatus) {
    case 'employed':
      stability = 25;
      if (this.financialInfo.employmentDuration >= 24) stability += 0;
      else if (this.financialInfo.employmentDuration >= 12) stability -= 5;
      else if (this.financialInfo.employmentDuration >= 6) stability -= 10;
      else stability -= 15;
      break;
    case 'self-employed':
      stability = 15;
      if (this.financialInfo.employmentDuration >= 36) stability += 5;
      else stability -= 5;
      break;
    case 'retired':
      stability = 20;
      break;
    case 'unemployed':
      stability = 0;
      break;
    case 'student':
      stability = 5;
      break;
  }
  
  return Math.max(0, stability);
};

module.exports = mongoose.model('Application', applicationSchema);
