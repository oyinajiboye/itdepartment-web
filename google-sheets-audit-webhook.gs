/**
 * ============================================================================
 * IT Department Nigeria (itdepartment.ng) — 30-Min AI Workflow Audit Receiver
 * ============================================================================
 * Saves every /book-audit form submission to a dedicated Google Sheet AND
 * sends an instant email notification to damola@itdepartment.ng.
 *
 * HOW TO SETUP IN 60 SECONDS:
 * 1. Create a new Google Sheet (e.g. "IT Department — 30-Min Audit Bookings").
 * 2. In the top menu, click Extensions -> Apps Script.
 * 3. Delete any code in the editor, paste this entire file, and press Save.
 * 4. Select `testSetup` in the top toolbar and click "Run" once to grant
 *    Google Sheets + Gmail/Mail permissions (and verify your test row & email).
 * 5. Click "Deploy" (top right) -> "New deployment" -> Type: "Web app":
 *    - Execute as: "Me"
 *    - Who has access: "Anyone"
 * 6. Copy the "Web app URL" (ends with /exec) and paste it into
 *    `book-audit.html` inside `data-google-sheet-url="..."`.
 * ============================================================================
 */

var NOTIFY_EMAIL = 'damola@itdepartment.ng';

function doPost(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();

    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        'Timestamp (WAT)',
        'Full Name',
        'Organisation',
        'Designation',
        'Work Email / Phone',
        'Available Date',
        'Preferred Time',
        'Status',
        'Source URL'
      ]);
      sheet.getRange(1, 1, 1, 9).setFontWeight('bold');
    }

    var raw = e && e.postData ? e.postData.contents : '{}';
    var data = JSON.parse(raw);

    var watTime = Utilities.formatDate(
      new Date(),
      'Africa/Lagos',
      'yyyy-MM-dd HH:mm:ss'
    );

    var fullName = data.full_name || '';
    var company = data.company_name || '';
    var designation = data.designation || data.role || '';
    var contact = data.contact || '';
    var availableDate = data.available_date || '';
    var preferredTime = data.preferred_time || '';
    var sourceUrl = data.source || 'https://itdepartment.ng/book-audit';

    sheet.appendRow([
      watTime,
      fullName,
      company,
      designation,
      contact,
      availableDate,
      preferredTime,
      'New 30-Min Audit Booking',
      sourceUrl
    ]);

    sendAuditNotification_({
      watTime: watTime,
      fullName: fullName,
      company: company,
      designation: designation,
      contact: contact,
      availableDate: availableDate,
      preferredTime: preferredTime,
      sourceUrl: sourceUrl
    });

    return ContentService.createTextOutput(
      JSON.stringify({ ok: true, message: 'Audit booking saved and notification sent' })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function sendAuditNotification_(info) {
  if (!NOTIFY_EMAIL) return;
  try {
    var subject =
      'New 30-Min AI Audit Booking: ' +
      (info.company || 'Unknown Organisation') +
      ' (' +
      (info.fullName || 'Lead') +
      ')';

    var body =
      'A new 30-minute AI Workflow Audit booking was submitted on itdepartment.ng.\n\n' +
      'Full Name: ' + info.fullName + '\n' +
      'Organisation: ' + info.company + '\n' +
      'Designation: ' + info.designation + '\n' +
      'Work Email / Phone: ' + info.contact + '\n' +
      'Available Date: ' + info.availableDate + '\n' +
      'Preferred Time: ' + info.preferredTime + '\n' +
      'Submitted (WAT): ' + info.watTime + '\n' +
      'Source: ' + info.sourceUrl + '\n';

    var htmlBody =
      '<div style="font-family:Arial,sans-serif;color:#111;max-width:560px;">' +
      '<h2 style="color:#174D27;margin-bottom:8px;">New 30-Min AI Workflow Audit Booking</h2>' +
      '<table cellpadding="6" cellspacing="0" border="1" style="border-collapse:collapse;border-color:#d8e2dc;width:100%;">' +
      '<tr><td><strong>Full Name</strong></td><td>' + escapeHtml_(info.fullName) + '</td></tr>' +
      '<tr><td><strong>Organisation</strong></td><td>' + escapeHtml_(info.company) + '</td></tr>' +
      '<tr><td><strong>Designation</strong></td><td>' + escapeHtml_(info.designation) + '</td></tr>' +
      '<tr><td><strong>Email / Phone</strong></td><td>' + escapeHtml_(info.contact) + '</td></tr>' +
      '<tr><td><strong>Available Date</strong></td><td>' + escapeHtml_(info.availableDate) + '</td></tr>' +
      '<tr><td><strong>Preferred Time</strong></td><td>' + escapeHtml_(info.preferredTime) + '</td></tr>' +
      '<tr><td><strong>Submitted (WAT)</strong></td><td>' + escapeHtml_(info.watTime) + '</td></tr>' +
      '</table>' +
      '<p style="font-size:12px;color:#555;margin-top:12px;">Source: ' + escapeHtml_(info.sourceUrl) + '</p>' +
      '</div>';

    var mailOptions = {
      to: NOTIFY_EMAIL,
      subject: subject,
      body: body,
      htmlBody: htmlBody
    };

    var emailMatch = String(info.contact || '').match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
    if (emailMatch) {
      mailOptions.replyTo = emailMatch[0];
    }

    MailApp.sendEmail(mailOptions);
  } catch (mailErr) {
    // Keep sheet write successful even if mail quota/permissions fail
    Logger.log('Notification email error: ' + mailErr);
  }
}

function escapeHtml_(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function testSetup() {
  doPost({
    postData: {
      contents: JSON.stringify({
        full_name: 'Test Lead',
        company_name: 'Test Organisation Ltd',
        designation: 'COO',
        contact: 'test@example.com / 08030000000',
        available_date: '2026-12-15',
        preferred_time: 'Morning (10:00 AM)',
        source: 'Apps Script testSetup'
      })
    }
  });
}
