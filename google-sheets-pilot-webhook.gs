/**
 * ============================================================================
 * IT Department Nigeria (itdepartment.ng) — Google Sheets Pilot Lead Receiver
 * ============================================================================
 * Handles Pilot, AI Automation, and 30-Min Audit Booking submissions, and
 * emails an instant notification to damola@itdepartment.ng.
 *
 * HOW TO UPDATE YOUR EXISTING SHEET:
 * 1. Open your Google Sheet -> Extensions -> Apps Script.
 * 2. Replace the code with this file and click Save.
 * 3. Run `testNotificationSetup` once if asked to authorize MailApp.
 * 4. Click Deploy -> Manage deployments -> Edit (pencil) -> New version -> Deploy.
 * ============================================================================
 */

var NOTIFY_EMAIL = 'damola@itdepartment.ng';

function doPost(e) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var raw = e && e.postData ? e.postData.contents : '{}';
    var data = JSON.parse(raw);

    var watTime = Utilities.formatDate(
      new Date(),
      'Africa/Lagos',
      'yyyy-MM-dd HH:mm:ss'
    );

    if (data.form_type === 'audit_booking') {
      var auditSheet = ss.getSheetByName('AI Audit Bookings');
      if (!auditSheet) {
        auditSheet = ss.insertSheet('AI Audit Bookings');
      }
      if (auditSheet.getLastRow() === 0) {
        auditSheet.appendRow([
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
        auditSheet.getRange(1, 1, 1, 9).setFontWeight('bold');
      }

      auditSheet.appendRow([
        watTime,
        data.full_name || '',
        data.company_name || '',
        data.designation || data.role || '',
        data.contact || '',
        data.available_date || '',
        data.preferred_time || '',
        'New 30-Min Audit Booking',
        data.source || 'itdepartment.ng/book-audit'
      ]);
    } else {
      var sheet = ss.getActiveSheet();

      // Automatically create the header row if the sheet is brand new
      if (sheet.getLastRow() === 0) {
        sheet.appendRow([
          'Timestamp (WAT)',
          'Full Name',
          'Role',
          'Organisation Name',
          'Work Email & Phone',
          'Staff Computers (PCs)',
          'Status',
          'Source URL'
        ]);
        sheet.getRange(1, 1, 1, 8).setFontWeight('bold');
      }

      sheet.appendRow([
        watTime,
        data.full_name || '',
        data.role || '',
        data.company_name || '',
        data.contact || '',
        data.staff_pcs || 20,
        data.form_type === 'ai_automation' ? 'New AI Automation Request' : 'New 7-Day Pilot Request',
        data.source || 'itdepartment.ng'
      ]);
    }

    sendLeadNotification_(data, watTime);

    return ContentService.createTextOutput(
      JSON.stringify({ ok: true, message: 'Lead saved to Google Sheet' })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function sendLeadNotification_(data, watTime) {
  if (!NOTIFY_EMAIL) return;
  try {
    var formLabel =
      data.form_type === 'audit_booking'
        ? '30-Min AI Workflow Audit Booking'
        : data.form_type === 'ai_automation'
        ? 'AI Workflow Audit Request'
        : '7-Day Free Pilot Request';

    var subject =
      'New ' + formLabel + ': ' +
      (data.company_name || 'Unknown Organisation') +
      ' (' + (data.full_name || 'Lead') + ')';

    var body =
      'A new ' + formLabel + ' was submitted on itdepartment.ng.\n\n' +
      'Full Name: ' + (data.full_name || '') + '\n' +
      'Organisation: ' + (data.company_name || '') + '\n' +
      'Role / Designation: ' + (data.designation || data.role || '') + '\n' +
      'Contact: ' + (data.contact || '') + '\n' +
      (data.available_date ? 'Available Date: ' + data.available_date + '\n' : '') +
      (data.preferred_time ? 'Preferred Time: ' + data.preferred_time + '\n' : '') +
      (data.workflow ? 'Workflow: ' + data.workflow + '\n' : '') +
      (data.notes ? 'Notes: ' + data.notes + '\n' : '') +
      (data.staff_pcs && data.form_type !== 'audit_booking' ? 'Staff PCs: ' + data.staff_pcs + '\n' : '') +
      'Submitted (WAT): ' + watTime + '\n' +
      'Source: ' + (data.source || 'itdepartment.ng') + '\n';

    var mailOptions = {
      to: NOTIFY_EMAIL,
      subject: subject,
      body: body
    };

    var emailMatch = String(data.contact || '').match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
    if (emailMatch) {
      mailOptions.replyTo = emailMatch[0];
    }

    MailApp.sendEmail(mailOptions);
  } catch (mailErr) {
    Logger.log('Notification email error: ' + mailErr);
  }
}

function testNotificationSetup() {
  MailApp.sendEmail({
    to: NOTIFY_EMAIL,
    subject: 'IT Department Sheet Notification Test',
    body: 'Notifications to ' + NOTIFY_EMAIL + ' are active.'
  });
}
