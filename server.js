const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 8080;
const CSV_FILE = path.join(__dirname, 'submissions.csv');

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend assets
app.use(express.static(__dirname));

// Helper to escape values for CSV format
function escapeCSV(val) {
  if (val === null || val === undefined) return '""';
  let str = String(val);
  // Double quotes inside must be escaped by doubling them
  str = str.replace(/"/g, '""');
  // Return value enclosed in double quotes
  return `"${str}"`;
}

// POST endpoint to handle form submission
app.post('/api/submit', (req, res) => {
  try {
    const { fullName, mobileNumber, dateOfMajlis, orderNotes } = req.body;

    // Backend validation check
    if (!fullName || !mobileNumber || !dateOfMajlis) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed: Name, Mobile Number, and Date of Majlis are required.'
      });
    }

    const timestamp = new Date().toISOString();
    
    // Check order count to generate Reference ID
    let orderCount = 1;
    if (fs.existsSync(CSV_FILE)) {
      const data = fs.readFileSync(CSV_FILE, 'utf8');
      const lines = data.split('\n').filter(line => line.trim() !== '');
      if (lines.length > 0) {
        orderCount = lines.length; // lines.length includes header, so it represents next order index
      }
    }

    // Generate Reference ID: ORD-k14-ddMMYY-number of order
    const date = new Date();
    const dd = String(date.getDate()).padStart(2, '0');
    const MM = String(date.getMonth() + 1).padStart(2, '0');
    const YY = String(date.getFullYear()).slice(-2);
    const dateStr = `${dd}${MM}${YY}`;
    const refId = `ORD-k14-${dateStr}-${orderCount}`;

    // Construct CSV row with Reference ID as first column
    const row = [
      escapeCSV(refId),
      escapeCSV(timestamp),
      escapeCSV(fullName),
      escapeCSV(mobileNumber),
      escapeCSV(dateOfMajlis),
      escapeCSV(orderNotes || '')
    ].join(',') + '\n';

    // Check if CSV exists, if not write headers first
    const fileExists = fs.existsSync(CSV_FILE);
    if (!fileExists) {
      const headers = [
        escapeCSV('Reference ID'),
        escapeCSV('Timestamp'),
        escapeCSV('Full Name'),
        escapeCSV('Mobile Number'),
        escapeCSV('Date of Majlis'),
        escapeCSV('Order Notes')
      ].join(',') + '\n';
      fs.writeFileSync(CSV_FILE, headers, 'utf8');
    }

    // Append submission data
    fs.appendFileSync(CSV_FILE, row, 'utf8');
    console.log(`[Success] New order request ${refId} logged in CSV for ${fullName}`);

    return res.status(200).json({
      success: true,
      message: 'Submission successfully written to CSV sheet.',
      referenceId: refId
    });

  } catch (error) {
    console.error('[Error] Failed to write submission:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while logging order.'
    });
  }
});

// Fallback to index.html for SPA routing if needed
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Start Express Server
app.listen(PORT, () => {
  console.log(`==================================================`);
  console.log(`BookMyTabarruk Server is active on port ${PORT}`);
  console.log(`Local URL: http://localhost:${PORT}`);
  console.log(`CSV File path: ${CSV_FILE}`);
  console.log(`==================================================`);
});
