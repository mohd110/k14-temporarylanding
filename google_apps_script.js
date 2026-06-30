// =====================================================================
// BookMyTabarruk - Google Apps Script
// Paste this entire script into Google Apps Script and deploy as a Web App
// =====================================================================

function doPost(e) {
  try {
    var data;

    // Try form-encoded first (sent via URLSearchParams / no-cors fetch)
    if (e.parameter && e.parameter.fullName) {
      data = e.parameter;
    }
    // Fallback: try JSON body (sent via standard fetch with Content-Type JSON)
    else if (e.postData && e.postData.contents) {
      data = JSON.parse(e.postData.contents);
    }
    else {
      throw new Error('No data received. e.parameter and e.postData.contents are both empty.');
    }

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
    // Log error to Apps Script logs for debugging
    Logger.log('doPost error: ' + err.message);
    Logger.log('e.parameter: ' + JSON.stringify(e.parameter));
    Logger.log('e.postData: ' + JSON.stringify(e.postData));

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
