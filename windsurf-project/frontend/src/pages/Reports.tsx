import React, { useState, useEffect } from 'react';
import { 
  ChartBarIcon,
  DocumentTextIcon,
  CalendarIcon,
  TrendingUpIcon,
  CurrencyDollarIcon,
  UserIcon
} from '@heroicons/react/24/outline';

const Reports: React.FC = () => {
  const [selectedReport, setSelectedReport] = useState('');
  const [dateRange, setDateRange] = useState({
    start: '',
    end: ''
  });

  const reports = [
    { id: 'loan_performance', name: 'Loan Performance Report', description: 'Analyze loan approval rates and performance metrics' },
    { id: 'risk_analysis', name: 'Risk Analysis Report', description: 'Detailed risk assessment and distribution analysis' },
    { id: 'user_activity', name: 'User Activity Report', description: 'Track user performance and activity patterns' },
    { id: 'document_processing', name: 'Document Processing Report', description: 'Document upload and processing statistics' },
    { id: 'financial_summary', name: 'Financial Summary Report', description: 'Comprehensive financial overview and trends' }
  ];

  const handleGenerateReport = () => {
    if (!selectedReport || !dateRange.start || !dateRange.end) {
      return;
    }
    // Generate report logic would go here
    console.log('Generating report:', selectedReport, dateRange);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Reports</h1>
        <p className="mt-1 text-sm text-gray-600">
          Generate and analyze comprehensive reports
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900">Generate Report</h2>
            </div>
            <div className="px-6 py-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Report Type
                </label>
                <select
                  value={selectedReport}
                  onChange={(e) => setSelectedReport(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                >
                  <option value="">Select Report Type</option>
                  {reports.map((report) => (
                    <option key={report.id} value={report.id}>
                      {report.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={dateRange.start}
                    onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={dateRange.end}
                    onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                  />
                </div>
              </div>

              <button
                onClick={handleGenerateReport}
                disabled={!selectedReport || !dateRange.start || !dateRange.end}
                className="w-full px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50"
              >
                Generate Report
              </button>
            </div>
          </div>

          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900">Quick Stats</h2>
            </div>
            <div className="px-6 py-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="text-center">
                  <div className="flex items-center justify-center w-12 h-12 mx-auto bg-blue-100 rounded-lg">
                    <ChartBarIcon className="h-6 w-6 text-blue-600" />
                  </div>
                  <p className="mt-2 text-sm font-medium text-gray-900">Total Applications</p>
                  <p className="text-2xl font-semibold text-gray-900">1,234</p>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center w-12 h-12 mx-auto bg-green-100 rounded-lg">
                    <TrendingUpIcon className="h-6 w-6 text-green-600" />
                  </div>
                  <p className="mt-2 text-sm font-medium text-gray-900">Approval Rate</p>
                  <p className="text-2xl font-semibold text-gray-900">78%</p>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center w-12 h-12 mx-auto bg-yellow-100 rounded-lg">
                    <CurrencyDollarIcon className="h-6 w-6 text-yellow-600" />
                  </div>
                  <p className="mt-2 text-sm font-medium text-gray-900">Total Volume</p>
                  <p className="text-2xl font-semibold text-gray-900">$2.4M</p>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center w-12 h-12 mx-auto bg-purple-100 rounded-lg">
                    <UserIcon className="h-6 w-6 text-purple-600" />
                  </div>
                  <p className="mt-2 text-sm font-medium text-gray-900">Active Users</p>
                  <p className="text-2xl font-semibold text-gray-900">45</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900">Available Reports</h2>
            </div>
            <div className="px-6 py-4 space-y-3">
              {reports.map((report) => (
                <div key={report.id} className="p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                  <div className="flex items-start">
                    <DocumentTextIcon className="h-5 w-5 text-gray-400 mr-3 mt-0.5" />
                    <div>
                      <h3 className="text-sm font-medium text-gray-900">{report.name}</h3>
                      <p className="text-xs text-gray-500 mt-1">{report.description}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900">Recent Reports</h2>
            </div>
            <div className="px-6 py-4 space-y-3">
              <div className="flex items-center justify-between py-2">
                <div>
                  <p className="text-sm font-medium text-gray-900">Loan Performance</p>
                  <p className="text-xs text-gray-500">Generated 2 hours ago</p>
                </div>
                <button className="text-primary-600 hover:text-primary-900 text-sm">
                  Download
                </button>
              </div>
              <div className="flex items-center justify-between py-2">
                <div>
                  <p className="text-sm font-medium text-gray-900">Risk Analysis</p>
                  <p className="text-xs text-gray-500">Generated yesterday</p>
                </div>
                <button className="text-primary-600 hover:text-primary-900 text-sm">
                  Download
                </button>
              </div>
              <div className="flex items-center justify-between py-2">
                <div>
                  <p className="text-sm font-medium text-gray-900">User Activity</p>
                  <p className="text-xs text-gray-500">Generated 3 days ago</p>
                </div>
                <button className="text-primary-600 hover:text-primary-900 text-sm">
                  Download
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reports;
