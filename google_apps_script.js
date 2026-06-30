// =====================================================================
// BookMyTabarruk - Google Apps Script
// Paste this entire script into Google Apps Script and deploy as a Web App
// =====================================================================

function doPost(e) {
  try {
    // Parse incoming JSON body
    var data = JSON.parse(e.postData.contents);

    // Open the active Google Sheet (the sheet this script is bound to)
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName('Submissions') || ss.insertSheet('Submissions');

    // Write headers if this is the first row
    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        'Reference ID',
        'Timestamp',
        'Full Name',
        'Mobile Number',
        'Date of Majlis',
        'Order Notes'
      ]);

      // Style the header row
      var headerRange = sheet.getRange(1, 1, 1, 6);
      headerRange.setBackground('#012114');
      headerRange.setFontColor('#dfba6b');
      headerRange.setFontWeight('bold');
      headerRange.setFontSize(11);
    }

    // Append the new order row
    sheet.appendRow([
      data.referenceId   || '',
      data.timestamp     || new Date().toISOString(),
      data.fullName      || '',
      data.mobileNumber  || '',
      data.dateOfMajlis  || '',
      data.orderNotes    || ''
    ]);

    // Auto-resize columns for readability
    sheet.autoResizeColumns(1, 6);

    return ContentService
      .createTextOutput(JSON.stringify({ success: true, referenceId: data.referenceId }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ success: false, error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// Simple GET handler for health check
function doGet(e) {
  return ContentService
    .createTextOutput(JSON.stringify({ status: 'BookMyTabarruk Sheet API is running' }))
    .setMimeType(ContentService.MimeType.JSON);
}
