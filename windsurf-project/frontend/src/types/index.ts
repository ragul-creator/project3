export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: 'loan_officer' | 'manager' | 'admin';
  department: 'personal_loans' | 'business_loans' | 'mortgage' | 'auto_loans' | 'credit_cards';
  employeeId: string;
  phone: string;
  permissions: string[];
  isActive: boolean;
  lastLogin?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Applicant {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  ssn: string;
  address: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
}

export interface LoanDetails {
  type: 'personal' | 'business' | 'mortgage' | 'auto' | 'credit_card';
  amount: number;
  term: number;
  purpose: string;
  interestRate?: number;
}

export interface FinancialInfo {
  annualIncome: number;
  employmentStatus: 'employed' | 'self-employed' | 'unemployed' | 'retired' | 'student';
  employerName?: string;
  employmentDuration?: number;
  monthlyExpenses?: number;
  existingDebts?: number;
  creditScore?: number;
}

export interface RiskAssessment {
  creditScore: number;
  debtToIncomeRatio: number;
  employmentStability: number;
  riskLevel: 'low' | 'medium' | 'high' | 'very_high';
  recommendedAction?: string;
  confidence: number;
}

export interface Decision {
  approvedAmount?: number;
  approvedInterestRate?: number;
  approvedTerm?: number;
  conditions?: string[];
  rejectionReason?: string;
  decidedBy: string;
  decidedAt: string;
}

export interface Note {
  content: string;
  author: User;
  createdAt: string;
}

export interface Application {
  _id: string;
  applicationNumber: string;
  applicant: Applicant;
  loanDetails: LoanDetails;
  financialInfo: FinancialInfo;
  documents: Document[];
  status: 'pending' | 'under_review' | 'approved' | 'rejected' | 'requires_more_info';
  assignedOfficer?: User;
  riskAssessment: RiskAssessment;
  decision?: Decision;
  notes: Note[];
  createdAt: string;
  updatedAt: string;
}

export interface Document {
  _id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  documentType: 'identity_proof' | 'income_proof' | 'employment_verification' | 'bank_statement' | 
                 'tax_return' | 'credit_report' | 'collateral_document' | 'business_document' | 'other';
  uploadedBy: User;
  application: string;
  extractedData: {
    text?: string;
    fields?: {
      fullName?: string;
      address?: string;
      phoneNumber?: string;
      email?: string;
      ssn?: string;
      employerName?: string;
      income?: number;
      accountNumber?: string;
      documentNumber?: string;
      issueDate?: string;
      expiryDate?: string;
    };
    confidence?: number;
  };
  verificationStatus: 'pending' | 'verified' | 'rejected' | 'manual_review_required';
  verificationNotes?: string;
  isProcessed: boolean;
  processingErrors?: string[];
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ApiResponse<T> {
  data?: T;
  message?: string;
  error?: string;
  success?: boolean;
}

export interface PaginationResponse<T> {
  data: T[];
  pagination: {
    current: number;
    pages: number;
    total: number;
  };
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role: 'loan_officer' | 'manager' | 'admin';
  department: 'personal_loans' | 'business_loans' | 'mortgage' | 'auto_loans' | 'credit_cards';
  employeeId: string;
  phone: string;
}

export interface AuthResponse {
  message: string;
  token: string;
  user: User;
}

export interface ApplicationFilters {
  status?: string;
  type?: string;
  assignedOfficer?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface UserStats {
  totalApplications: number;
  pendingApplications: number;
  approvedApplications: number;
  rejectedApplications: number;
  underReviewApplications: number;
  totalLoanAmount: number;
  averageProcessingTime: number;
}
