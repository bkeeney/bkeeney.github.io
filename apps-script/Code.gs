/**
 * Contact form backend for bkeeney.com.
 * Deploy at script.google.com as a web app (Execute as: Me, Access: Anyone),
 * then put the /exec URL in the data-endpoint attribute of the form in index.html.
 *
 * Set the recipient under Project Settings > Script properties:
 *   TO_EMAIL = the address that should receive messages
 */

function doPost(e) {
  try {
    var d = JSON.parse(e.postData.contents);
    // Honeypot: bots fill this in, people never see it. Pretend success.
    if (d.website) return reply_({ ok: true });

    var name = String(d.name || '').trim();
    var email = String(d.email || '').trim();
    var message = String(d.message || '').trim();

    if (!name || !message || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ||
        name.length > 200 || email.length > 200 || message.length > 5000) {
      return reply_({ ok: false, error: 'invalid' });
    }

    var to = PropertiesService.getScriptProperties().getProperty('TO_EMAIL');
    if (!to) return reply_({ ok: false, error: 'server' });

    MailApp.sendEmail({
      to: to,
      replyTo: email,
      name: 'bkeeney.com contact form',
      subject: 'Website contact from ' + name.replace(/[\r\n]+/g, ' '),
      body: 'From: ' + name + ' <' + email + '>\n\n' + message
    });
    return reply_({ ok: true });
  } catch (err) {
    return reply_({ ok: false, error: 'server' });
  }
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
