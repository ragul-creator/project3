# IntelliCredit - Installation Guide

## Overview

IntelliCredit is a comprehensive loan approval platform for banks that processes and analyzes loan documents with AI-powered automation. This guide will help you set up the complete development environment.

## Prerequisites

- Node.js (v16 or higher)
- MongoDB (v5.0 or higher)
- npm or yarn package manager
- Git

## Project Structure

```
windsurf-project/
 backend/           # Node.js API server
 frontend/          # React.js frontend application
 README.md          # Project overview
 INSTALL.md         # This installation guide
```

## Installation Steps

### 1. Clone the Repository

```bash
git clone <repository-url>
cd windsurf-project
```

### 2. Backend Setup

Navigate to the backend directory and install dependencies:

```bash
cd backend
npm install
```

#### Environment Configuration

Create a `.env` file in the backend directory:

```bash
cp .env.example .env
```

Edit the `.env` file with your configuration:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Database Configuration
MONGODB_URI=mongodb://localhost:27017/intellicredit
MONGODB_TEST_URI=mongodb://localhost:27017/intellicredit_test

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-here
JWT_EXPIRE=7d

# File Upload Configuration
UPLOAD_PATH=./uploads
MAX_FILE_SIZE=10485760

# CORS Configuration
FRONTEND_URL=http://localhost:3000
```

#### Database Setup

Make sure MongoDB is running on your system. You can start it with:

```bash
# On macOS with Homebrew
brew services start mongodb-community

# On Windows
net start MongoDB

# On Linux
sudo systemctl start mongod
```

### 3. Frontend Setup

Navigate to the frontend directory and install dependencies:

```bash
cd ../frontend
npm install
```

#### Environment Configuration

Create a `.env` file in the frontend directory:

```env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_UPLOAD_URL=http://localhost:5000/api/documents/upload
```

### 4. Start the Development Servers

#### Backend Server

In the backend directory:

```bash
npm run dev
```

The backend server will start on `http://localhost:5000`

#### Frontend Server

In a new terminal, navigate to the frontend directory:

```bash
npm start
```

The frontend application will start on `http://localhost:3000`

## Default Users

The system comes with pre-configured demo users:

### Admin User
- **Email**: admin@intellicredit.com
- **Password**: admin123
- **Role**: Admin
- **Permissions**: Full system access

### Manager User
- **Email**: manager@intellicredit.com
- **Password**: manager123
- **Role**: Manager
- **Permissions**: Can manage applications, users, and view reports

### Loan Officer User
- **Email**: officer@intellicredit.com
- **Password**: officer123
- **Role**: Loan Officer
- **Permissions**: Can process applications and upload documents

## Features

### Core Functionality
- **User Authentication**: Secure JWT-based authentication with role-based access
- **Application Management**: Create, review, and approve loan applications
- **Document Processing**: Upload and parse documents with OCR support
- **Risk Assessment**: Automated credit scoring and risk analysis
- **User Management**: Manage system users and permissions
- **Reporting**: Generate comprehensive reports and analytics

### Document Types Supported
- PDF files
- Word documents (.doc, .docx)
- Images (.jpg, .jpeg, .png, .tiff, .bmp)
- Bank statements
- Income verification
- Identity documents
- Employment verification

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile

### Applications
- `GET /api/applications` - List all applications
- `POST /api/applications` - Create new application
- `GET /api/applications/:id` - Get application details
- `PUT /api/applications/:id/status` - Update application status
- `POST /api/applications/:id/decision` - Make decision on application

### Documents
- `POST /api/documents/upload` - Upload document
- `GET /api/documents/:id` - Get document details
- `PUT /api/documents/:id/verify` - Verify document
- `DELETE /api/documents/:id` - Delete document

### Users
- `GET /api/users` - List all users
- `POST /api/users` - Create new user
- `GET /api/users/:id` - Get user details
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Deactivate user

## Development

### Backend Development

The backend uses:
- **Express.js** for the web framework
- **Mongoose** for MongoDB ODM
- **JWT** for authentication
- **Multer** for file uploads
- **pdf-parse** for PDF processing
- **Tesseract.js** for OCR
- **Joi** for validation
- **bcryptjs** for password hashing

### Frontend Development

The frontend uses:
- **React.js** with TypeScript
- **React Router** for navigation
- **React Query** for data fetching
- **Tailwind CSS** for styling
- **Axios** for API calls
- **react-hot-toast** for notifications
- **Chart.js** for data visualization

### Running Tests

```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd frontend
npm test
```

### Building for Production

```bash
# Build frontend
cd frontend
npm run build

# Backend production setup
cd ../backend
npm start
```

## Troubleshooting

### Common Issues

1. **MongoDB Connection Error**
   - Ensure MongoDB is running
   - Check the connection string in `.env` file
   - Verify MongoDB is accessible on the specified port

2. **File Upload Issues**
   - Check if the uploads directory exists and has proper permissions
   - Verify file size limits in configuration
   - Ensure supported file formats

3. **Authentication Issues**
   - Verify JWT secret is set in `.env` file
   - Check token expiration settings
   - Ensure proper CORS configuration

4. **Frontend Build Issues**
   - Clear node_modules and reinstall dependencies
   - Check environment variables
   - Verify API URL configuration

### Getting Help

1. Check the console logs for detailed error messages
2. Verify all environment variables are properly set
3. Ensure all dependencies are installed correctly
4. Check MongoDB connection and database permissions

## Security Considerations

- Change default passwords in production
- Use strong JWT secrets
- Enable HTTPS in production
- Implement rate limiting
- Regular security updates
- Input validation and sanitization
- File upload security checks

## Production Deployment

### Backend Deployment
1. Set up production MongoDB instance
2. Configure environment variables for production
3. Set up reverse proxy (nginx/Apache)
4. Enable SSL/TLS
5. Set up monitoring and logging

### Frontend Deployment
1. Build the production bundle
2. Configure web server (nginx/Apache)
3. Set up CDN for static assets
4. Enable HTTPS
5. Configure caching strategies

## Support

For technical support or questions about the installation process, please refer to the project documentation or contact the development team.

## License

This project is licensed under the MIT License. See the LICENSE file for details.
