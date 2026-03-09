// api/contact.js — Contact Form Handler

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return res.status(200).end();

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { name, email, subject, message, type } = req.body;

    if (!name || !email || !message) {
      return res.status(400).json({
        success: false,
        error: 'Name, email, and message are required.'
      });
    }

    // Email regex validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ success: false, error: 'Invalid email address.' });
    }

    const contactTypes = {
      general: 'General Enquiry',
      volunteer: 'Volunteer Application',
      partnership: 'Partnership Request',
      media: 'Media / Press',
      donation: 'Donation Enquiry'
    };

    const contactRecord = {
      id: `CTL-${Date.now()}`,
      name,
      email,
      subject: subject || contactTypes[type] || 'General Enquiry',
      message,
      type: type || 'general',
      timestamp: new Date().toISOString()
    };

    // Send email if configured
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      try {
        const nodemailer = require('nodemailer');
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST || 'smtp.gmail.com',
          port: 587,
          secure: false,
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
          }
        });

        await transporter.sendMail({
          from: `"Touching Life Website" <${process.env.EMAIL_USER}>`,
          to: process.env.ADMIN_EMAIL || process.env.EMAIL_USER,
          replyTo: email,
          subject: `📬 [${contactRecord.subject}] from ${name}`,
          html: `
            <div style="font-family:sans-serif;max-width:600px;margin:0 auto;">
              <h2 style="color:#1A3D2B;">New Contact Form Submission</h2>
              <table style="width:100%;border-collapse:collapse;">
                <tr><td style="padding:8px;border:1px solid #eee;font-weight:bold;">ID</td><td style="padding:8px;border:1px solid #eee;">${contactRecord.id}</td></tr>
                <tr><td style="padding:8px;border:1px solid #eee;font-weight:bold;">Name</td><td style="padding:8px;border:1px solid #eee;">${name}</td></tr>
                <tr><td style="padding:8px;border:1px solid #eee;font-weight:bold;">Email</td><td style="padding:8px;border:1px solid #eee;"><a href="mailto:${email}">${email}</a></td></tr>
                <tr><td style="padding:8px;border:1px solid #eee;font-weight:bold;">Type</td><td style="padding:8px;border:1px solid #eee;">${contactRecord.subject}</td></tr>
                <tr><td style="padding:8px;border:1px solid #eee;font-weight:bold;">Message</td><td style="padding:8px;border:1px solid #eee;">${message.replace(/\n/g, '<br>')}</td></tr>
                <tr><td style="padding:8px;border:1px solid #eee;font-weight:bold;">Time</td><td style="padding:8px;border:1px solid #eee;">${new Date().toLocaleString('en-NG')}</td></tr>
              </table>
            </div>
          `
        });

        // Auto-reply to sender
        await transporter.sendMail({
          from: `"Touching Life Initiative" <${process.env.EMAIL_USER}>`,
          to: email,
          subject: 'We received your message — Touching Life Initiative',
          html: `
            <div style="font-family:sans-serif;max-width:600px;margin:0 auto;background:#FAF7F2;padding:40px;border-radius:8px;">
              <h2 style="color:#1A3D2B;">Hello ${name},</h2>
              <p style="color:#6B6157;line-height:1.8;">Thank you for reaching out to Touching Life Initiative. We've received your message and will respond within <strong>48 hours</strong>.</p>
              <div style="background:#F5EFE0;padding:16px;border-left:3px solid #C4532A;border-radius:4px;margin:20px 0;">
                <p style="margin:0;color:#1C1C1C;font-style:italic;">"${message.substring(0, 200)}${message.length > 200 ? '...' : ''}"</p>
              </div>
              <p style="color:#6B6157;font-size:14px;">Your reference: <strong>${contactRecord.id}</strong></p>
              <p style="color:#999;font-size:12px;border-top:1px solid #e5e5e5;padding-top:16px;">Touching Life Initiative | touchinglife.org</p>
            </div>
          `
        });
      } catch (emailError) {
        console.error('Contact email error:', emailError.message);
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Your message has been received. We will respond within 48 hours.',
      referenceId: contactRecord.id
    });

  } catch (error) {
    console.error('Contact API error:', error);
    return res.status(500).json({ success: false, error: 'Server error. Please try again.' });
  }
};
