const fs = require('fs').promises;
const path = require('path');
const pdf = require('pdf-parse');
const Tesseract = require('tesseract.js');

class DocumentProcessor {
  constructor() {
    this.supportedFormats = ['.pdf', '.jpg', '.jpeg', '.png', '.tiff', '.bmp', '.doc', '.docx'];
  }

  async processDocument(filePath, mimeType) {
    try {
      let extractedText = '';
      let extractedFields = {};
      let confidence = 0;

      if (mimeType === 'application/pdf') {
        const dataBuffer = await fs.readFile(filePath);
        const pdfData = await pdf(dataBuffer);
        extractedText = pdfData.text;
        confidence = 0.8; // PDF parsing is generally reliable
      } else if (mimeType.startsWith('image/')) {
        const result = await Tesseract.recognize(
          filePath,
          'eng',
          {
            logger: (m) => console.log(m)
          }
        );
        extractedText = result.data.text;
        confidence = result.data.confidence / 100;
      } else {
        throw new Error('Unsupported file format');
      }

      // Extract structured data from text
      extractedFields = this.extractFields(extractedText);

      return {
        text: extractedText,
        fields: extractedFields,
        confidence: confidence
      };
    } catch (error) {
      console.error('Document processing error:', error);
      throw new Error(`Failed to process document: ${error.message}`);
    }
  }

  extractFields(text) {
    const fields = {};
    const lowerText = text.toLowerCase();

    // Extract name patterns
    const namePatterns = [
      /(?:name|applicant|borrower):\s*([a-zA-Z\s]+)/gi,
      /([A-Z][a-z]+\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/g
    ];

    for (const pattern of namePatterns) {
      const matches = text.match(pattern);
      if (matches && matches.length > 0) {
        const name = matches[0].split(':')[1]?.trim() || matches[0];
        if (name && name.length > 3 && name.split(' ').length >= 2) {
          fields.fullName = name;
          break;
        }
      }
    }

    // Extract email
    const emailPattern = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
    const emailMatch = text.match(emailPattern);
    if (emailMatch && emailMatch.length > 0) {
      fields.email = emailMatch[0];
    }

    // Extract phone numbers
    const phonePatterns = [
      /\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/g,
      /\b\(\d{3}\)\s*\d{3}[-.]?\d{4}\b/g,
      /\b\d{10}\b/g
    ];

    for (const pattern of phonePatterns) {
      const phoneMatch = text.match(pattern);
      if (phoneMatch && phoneMatch.length > 0) {
        fields.phoneNumber = phoneMatch[0];
        break;
      }
    }

    // Extract SSN (pattern: XXX-XX-XXXX or XXXXXXXXX)
    const ssnPattern = /\b\d{3}-\d{2}-\d{4}\b|\b\d{9}\b/g;
    const ssnMatch = text.match(ssnPattern);
    if (ssnMatch && ssnMatch.length > 0) {
      fields.ssn = ssnMatch[0];
    }

    // Extract address
    const addressPatterns = [
      /(?:address|street|city|state|zip):\s*([^\n]+)/gi,
      /(\d+\s+[A-Za-z\s]+\s+(?:Street|St|Avenue|Ave|Road|Rd|Drive|Dr|Lane|Ln|Boulevard|Blvd)[^\n]*)/gi
    ];

    for (const pattern of addressPatterns) {
      const addressMatch = text.match(pattern);
      if (addressMatch && addressMatch.length > 0) {
        const address = addressMatch[0].split(':')[1]?.trim() || addressMatch[0];
        if (address && address.length > 10) {
          fields.address = address;
          break;
        }
      }
    }

    // Extract income patterns
    const incomePatterns = [
      /(?:income|salary|earnings):\s*\$?([\d,]+)/gi,
      /\$([\d,]+)\s*(?:year|annual|monthly|per)/gi,
      /(?:gross|net)\s*income:\s*\$?([\d,]+)/gi
    ];

    for (const pattern of incomePatterns) {
      const incomeMatch = text.match(pattern);
      if (incomeMatch && incomeMatch.length > 0) {
        const incomeStr = incomeMatch[0].match(/[\d,]+/)[0];
        const income = parseInt(incomeStr.replace(/,/g, ''));
        if (income > 0 && income < 10000000) { // Reasonable income range
          fields.income = income;
          break;
        }
      }
    }

    // Extract employer name
    const employerPatterns = [
      /(?:employer|company|organization):\s*([A-Za-z\s&]+)/gi,
      /(?:work at|employed by|work for)\s+([A-Za-z\s&]+)/gi
    ];

    for (const pattern of employerPatterns) {
      const employerMatch = text.match(pattern);
      if (employerMatch && employerMatch.length > 0) {
        const employer = employerMatch[0].split(':')[1]?.trim() || employerMatch[0].split(/\s+/).slice(2).join(' ');
        if (employer && employer.length > 2 && employer.length < 100) {
          fields.employerName = employer;
          break;
        }
      }
    }

    // Extract account numbers
    const accountPattern = /(?:account|acct|account\s*#)\s*[:#]?\s*([\dXx-]+)/gi;
    const accountMatch = text.match(accountPattern);
    if (accountMatch && accountMatch.length > 0) {
      fields.accountNumber = accountMatch[0].match(/[\dXx-]+/)[0];
    }

    // Extract document numbers
    const docNumberPatterns = [
      /(?:document|doc|id|identification)\s*[:#]?\s*([A-Z0-9]+)/gi,
      /(?:license|passport)\s*[:#]?\s*([A-Z0-9]+)/gi
    ];

    for (const pattern of docNumberPatterns) {
      const docMatch = text.match(pattern);
      if (docMatch && docMatch.length > 0) {
        fields.documentNumber = docMatch[0].match(/[A-Z0-9]+/)[0];
        break;
      }
    }

    // Extract dates
    const datePatterns = [
      /(\d{1,2}\/\d{1,2}\/\d{4})/g,
      /(\d{1,2}-\d{1,2}-\d{4})/g,
      /(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{1,2},?\s+\d{4}/gi
    ];

    const dates = [];
    for (const pattern of datePatterns) {
      const dateMatches = text.match(pattern);
      if (dateMatches) {
        dates.push(...dateMatches);
      }
    }

    if (dates.length > 0) {
      // Try to parse the first date as issue date
      const issueDate = new Date(dates[0]);
      if (!isNaN(issueDate.getTime())) {
        fields.issueDate = issueDate;
      }

      // If there are multiple dates, try the last one as expiry date
      if (dates.length > 1) {
        const expiryDate = new Date(dates[dates.length - 1]);
        if (!isNaN(expiryDate.getTime()) && expiryDate > issueDate) {
          fields.expiryDate = expiryDate;
        }
      }
    }

    return fields;
  }

  validateDocument(filePath, mimeType) {
    const ext = path.extname(filePath).toLowerCase();
    
    if (!this.supportedFormats.includes(ext)) {
      throw new Error(`Unsupported file format: ${ext}`);
    }

    const maxSize = 10 * 1024 * 1024; // 10MB
    if (mimeType && !mimeType.startsWith('application/pdf') && !mimeType.startsWith('image/')) {
      throw new Error(`Unsupported MIME type: ${mimeType}`);
    }

    return true;
  }

  async cleanup(filePath) {
    try {
      await fs.unlink(filePath);
    } catch (error) {
      console.error('Cleanup error:', error);
    }
  }
}

module.exports = DocumentProcessor;
