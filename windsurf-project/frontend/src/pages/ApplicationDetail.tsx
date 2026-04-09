import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import apiService from '../services/api';
import { Application, Document } from '../types';
import { 
  ArrowLeftIcon,
  DocumentTextIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  UserIcon,
  CurrencyDollarIcon,
  CalendarIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';

const ApplicationDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [application, setApplication] = useState<Application | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (id) {
      fetchApplicationDetails();
    }
  }, [id]);

  const fetchApplicationDetails = async () => {
    try {
      setIsLoading(true);
      const [applicationResponse, documentsResponse] = await Promise.all([
        apiService.getApplication(id!),
        apiService.getApplicationDocuments(id!)
      ]);
      
      setApplication(applicationResponse.application);
      setDocuments(documentsResponse.documents || []);
    } catch (error) {
      console.error('Failed to fetch application details:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'text-success-600 bg-success-100';
      case 'rejected':
        return 'text-danger-600 bg-danger-100';
      case 'under_review':
        return 'text-primary-600 bg-primary-100';
      case 'pending':
        return 'text-warning-600 bg-warning-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const getRiskColor = (riskLevel: string) => {
    switch (riskLevel) {
      case 'low':
        return 'text-success-600 bg-success-100';
      case 'medium':
        return 'text-warning-600 bg-warning-100';
      case 'high':
        return 'text-danger-600 bg-danger-100';
      case 'very_high':
        return 'text-danger-800 bg-danger-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!application) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-medium text-gray-900">Application not found</h3>
        <Link
          to="/applications"
          className="mt-4 inline-flex items-center text-primary-600 hover:text-primary-500"
        >
          <ArrowLeftIcon className="h-4 w-4 mr-2" />
          Back to Applications
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link
            to="/applications"
            className="text-gray-400 hover:text-gray-600"
          >
            <ArrowLeftIcon className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">
              Application {application.applicationNumber}
            </h1>
            <p className="mt-1 text-sm text-gray-600">
              Submitted on {new Date(application.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
        <div className="flex space-x-3">
          <span className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${getStatusColor(application.status)}`}>
            {application.status.replace('_', ' ')}
          </span>
          <span className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${getRiskColor(application.riskAssessment.riskLevel)}`}>
            Risk: {application.riskAssessment.riskLevel.replace('_', ' ')}
          </span>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Applicant Information */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900">Applicant Information</h2>
            </div>
            <div className="px-6 py-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-sm font-medium text-gray-500">Full Name</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {application.applicant.firstName} {application.applicant.lastName}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Email</dt>
                  <dd className="mt-1 text-sm text-gray-900">{application.applicant.email}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Phone</dt>
                  <dd className="mt-1 text-sm text-gray-900">{application.applicant.phone}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Date of Birth</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {new Date(application.applicant.dateOfBirth).toLocaleDateString()}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-sm font-medium text-gray-500">Address</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {application.applicant.address.street}<br />
                    {application.applicant.address.city}, {application.applicant.address.state} {application.applicant.address.zipCode}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Loan Details */}
          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900">Loan Details</h2>
            </div>
            <div className="px-6 py-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-sm font-medium text-gray-500">Loan Type</dt>
                  <dd className="mt-1 text-sm text-gray-900 capitalize">
                    {application.loanDetails.type.replace('_', ' ')}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Amount Requested</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    ${application.loanDetails.amount.toLocaleString()}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Term (months)</dt>
                  <dd className="mt-1 text-sm text-gray-900">{application.loanDetails.term}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Purpose</dt>
                  <dd className="mt-1 text-sm text-gray-900">{application.loanDetails.purpose}</dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Financial Information */}
          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900">Financial Information</h2>
            </div>
            <div className="px-6 py-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-sm font-medium text-gray-500">Annual Income</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    ${application.financialInfo.annualIncome.toLocaleString()}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Employment Status</dt>
                  <dd className="mt-1 text-sm text-gray-900 capitalize">
                    {application.financialInfo.employmentStatus.replace('_', ' ')}
                  </dd>
                </div>
                {application.financialInfo.employerName && (
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Employer</dt>
                    <dd className="mt-1 text-sm text-gray-900">
                      {application.financialInfo.employerName}
                    </dd>
                  </div>
                )}
                {application.financialInfo.creditScore && (
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Credit Score</dt>
                    <dd className="mt-1 text-sm text-gray-900">
                      {application.financialInfo.creditScore}
                    </dd>
                  </div>
                )}
                {application.financialInfo.monthlyExpenses && (
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Monthly Expenses</dt>
                    <dd className="mt-1 text-sm text-gray-900">
                      ${application.financialInfo.monthlyExpenses.toLocaleString()}
                    </dd>
                  </div>
                )}
                {application.financialInfo.existingDebts && (
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Existing Debts</dt>
                    <dd className="mt-1 text-sm text-gray-900">
                      ${application.financialInfo.existingDebts.toLocaleString()}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Risk Assessment */}
          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900">Risk Assessment</h2>
            </div>
            <div className="px-6 py-4 space-y-4">
              <div>
                <dt className="text-sm font-medium text-gray-500">Risk Level</dt>
                <dd className="mt-1">
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getRiskColor(application.riskAssessment.riskLevel)}`}>
                    {application.riskAssessment.riskLevel.replace('_', ' ')}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Credit Score</dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {application.riskAssessment.creditScore}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Debt-to-Income Ratio</dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {application.riskAssessment.debtToIncomeRatio.toFixed(1)}%
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Confidence Score</dt>
                <dd className="mt-1">
                  <div className="flex items-center">
                    <div className="flex-1 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-primary-600 h-2 rounded-full"
                        style={{ width: `${application.riskAssessment.confidence}%` }}
                      ></div>
                    </div>
                    <span className="ml-2 text-sm text-gray-900">
                      {application.riskAssessment.confidence}%
                    </span>
                  </div>
                </dd>
              </div>
            </div>
          </div>

          {/* Documents */}
          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900">Documents</h2>
            </div>
            <div className="px-6 py-4">
              {documents.length === 0 ? (
                <p className="text-sm text-gray-500">No documents uploaded</p>
              ) : (
                <div className="space-y-3">
                  {documents.map((doc) => (
                    <div key={doc._id} className="flex items-center justify-between py-2">
                      <div className="flex items-center">
                        <DocumentTextIcon className="h-5 w-5 text-gray-400 mr-3" />
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {doc.originalName}
                          </p>
                          <p className="text-xs text-gray-500">
                            {doc.documentType.replace('_', ' ')} · {(doc.size / 1024).toFixed(1)} KB
                          </p>
                        </div>
                      </div>
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        doc.verificationStatus === 'verified' ? 'bg-success-100 text-success-800' :
                        doc.verificationStatus === 'rejected' ? 'bg-danger-100 text-danger-800' :
                        'bg-warning-100 text-warning-800'
                      }`}>
                        {doc.verificationStatus.replace('_', ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Decision */}
          {application.decision && (
            <div className="bg-white shadow rounded-lg">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-medium text-gray-900">Decision</h2>
              </div>
              <div className="px-6 py-4 space-y-4">
                {application.status === 'approved' ? (
                  <>
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Approved Amount</dt>
                      <dd className="mt-1 text-sm text-gray-900">
                        ${application.decision.approvedAmount?.toLocaleString()}
                      </dd>
                    </div>
                    {application.decision.approvedInterestRate && (
                      <div>
                        <dt className="text-sm font-medium text-gray-500">Interest Rate</dt>
                        <dd className="mt-1 text-sm text-gray-900">
                          {application.decision.approvedInterestRate}%
                        </dd>
                      </div>
                    )}
                    {application.decision.approvedTerm && (
                      <div>
                        <dt className="text-sm font-medium text-gray-500">Term</dt>
                        <dd className="mt-1 text-sm text-gray-900">
                          {application.decision.approvedTerm} months
                        </dd>
                      </div>
                    )}
                  </>
                ) : (
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Rejection Reason</dt>
                    <dd className="mt-1 text-sm text-gray-900">
                      {application.decision.rejectionReason}
                    </dd>
                  </div>
                )}
                <div>
                  <dt className="text-sm font-medium text-gray-500">Decision Date</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {new Date(application.decision.decidedAt).toLocaleDateString()}
                  </dd>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ApplicationDetail;
