# IntelliCredit - Loan Approval Platform

A comprehensive platform for banks to streamline loan approval processes through intelligent document processing and analysis.

## Features

- **Document Upload & Processing**: Support for multiple document formats (PDF, DOC, DOCX, images)
- **AI-Powered Analysis**: Automatic extraction of key information from financial documents
- **Credit Scoring**: Advanced algorithms to assess creditworthiness
- **Risk Assessment**: Comprehensive risk evaluation based on multiple factors
- **Dashboard**: Real-time monitoring of loan applications
- **Notifications**: Automated status updates for applicants and officers
- **Reporting**: Detailed analytics and compliance reports

## Technology Stack

### Backend
- **Node.js** with Express.js
- **MongoDB** for data storage
- **Multer** for file uploads
- **PDF-parse** for document processing
- **Tesseract.js** for OCR
- **JWT** for authentication

### Frontend
- **React.js** with TypeScript
- **Tailwind CSS** for styling
- **Axios** for API calls
- **Chart.js** for analytics
- **React Router** for navigation

## Getting Started

### Prerequisites
- Node.js (v16+)
- MongoDB
- Git

### Installation

1. Clone the repository
2. Install dependencies for both backend and frontend
3. Set up environment variables
4. Start the development servers

## Project Structure

```
intellicredit/
|-- backend/
|   |-- src/
|   |   |-- controllers/
|   |   |-- models/
|   |   |-- routes/
|   |   |-- middleware/
|   |   |-- utils/
|   |   |-- config/
|   |-- uploads/
|   |-- package.json
|-- frontend/
|   |-- src/
|   |   |-- components/
|   |   |-- pages/
|   |   |-- services/
|   |   |-- utils/
|   |   |-- types/
|   |-- public/
|   |-- package.json
|-- docs/
|-- README.md
```

## API Documentation

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration

### Applications
- `GET /api/applications` - Get all applications
- `POST /api/applications` - Create new application
- `GET /api/applications/:id` - Get application details
- `PUT /api/applications/:id` - Update application status

### Documents
- `POST /api/documents/upload` - Upload document
- `GET /api/documents/:id` - Get document details
- `POST /api/documents/analyze` - Analyze document

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

This project is licensed under the MIT License.
