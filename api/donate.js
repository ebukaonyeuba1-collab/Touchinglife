// api/donate.js — Donation Submission Handler
// Logs donations and sends confirmation emails

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return res.status(200).end();

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { name, email, amount, message } = req.body;

    // Validate required fields
    if (!amount || isNaN(Number(amount)) || Number(amount) < 100) {
      return res.status(400).json({
        success: false,
        error: 'Valid donation amount (minimum ₦100) is required'
      });
    }

    const donationRecord = {
      id: `TL-${Date.now()}`,
      name: name || 'Anonymous',
      email: email || null,
      amount: Number(amount),
      message: message || '',
      timestamp: new Date().toISOString(),
      status: 'pending_confirmation'
    };

    // --- EMAIL NOTIFICATION (add SMTP details in Vercel env vars) ---
    // To enable: set EMAIL_USER and EMAIL_PASS in Vercel project settings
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

        // Notify the NGO admin
        await transporter.sendMail({
          from: `"Touching Life Website" <${process.env.EMAIL_USER}>`,
          to: process.env.ADMIN_EMAIL || process.env.EMAIL_USER,
          subject: `💚 New Donation: ₦${Number(amount).toLocaleString()} from ${donationRecord.name}`,
          html: `
            <div style="font-family:sans-serif;max-width:600px;margin:0 auto;">
              <h2 style="color:#1A3D2B;">New Donation Received</h2>
              <table style="width:100%;border-collapse:collapse;">
                <tr><td style="padding:8px;border:1px solid #eee;font-weight:bold;">Donation ID</td><td style="padding:8px;border:1px solid #eee;">${donationRecord.id}</td></tr>
                <tr><td style="padding:8px;border:1px solid #eee;font-weight:bold;">Donor Name</td><td style="padding:8px;border:1px solid #eee;">${donationRecord.name}</td></tr>
                <tr><td style="padding:8px;border:1px solid #eee;font-weight:bold;">Donor Email</td><td style="padding:8px;border:1px solid #eee;">${donationRecord.email || 'Not provided'}</td></tr>
                <tr><td style="padding:8px;border:1px solid #eee;font-weight:bold;">Amount</td><td style="padding:8px;border:1px solid #eee;color:#C4532A;font-size:18px;">₦${Number(amount).toLocaleString()}</td></tr>
                <tr><td style="padding:8px;border:1px solid #eee;font-weight:bold;">Message</td><td style="padding:8px;border:1px solid #eee;">${donationRecord.message || 'No message'}</td></tr>
                <tr><td style="padding:8px;border:1px solid #eee;font-weight:bold;">Time</td><td style="padding:8px;border:1px solid #eee;">${new Date().toLocaleString('en-NG')}</td></tr>
              </table>
              <p style="color:#666;font-size:12px;margin-top:20px;">Verify transfer in your bank app and update the fund tracker.</p>
            </div>
          `
        });

        // Send receipt to donor if email provided
        if (email) {
          await transporter.sendMail({
            from: `"Touching Life Initiative" <${process.env.EMAIL_USER}>`,
            to: email,
            subject: `Thank you for your donation — Touching Life Initiative`,
            html: `
              <div style="font-family:sans-serif;max-width:600px;margin:0 auto;background:#FAF7F2;padding:40px;border-radius:8px;">
                <h1 style="color:#1A3D2B;font-size:28px;">Thank You, ${donationRecord.name}!</h1>
                <p style="color:#6B6157;line-height:1.8;">Your donation of <strong style="color:#C4532A;">₦${Number(amount).toLocaleString()}</strong> to Touching Life Initiative has been received and logged.</p>
                <div style="background:#1A3D2B;color:white;padding:20px;border-radius:6px;margin:20px 0;">
                  <p style="margin:0;font-size:12px;text-transform:uppercase;letter-spacing:2px;opacity:0.6;">Donation Reference</p>
                  <p style="margin:8px 0 0;font-size:20px;font-weight:bold;">${donationRecord.id}</p>
                </div>
                <p style="color:#6B6157;font-size:14px;line-height:1.8;">Please use the bank transfer details provided on the website to complete your donation. Once confirmed, your contribution will be reflected on our public fund tracker.</p>
                <div style="border-top:1px solid #e5e5e5;padding-top:20px;margin-top:20px;">
                  <p style="color:#999;font-size:12px;">Touching Life Initiative | touchinglife.org<br>Every naira is publicly tracked and accounted for.</p>
                </div>
              </div>
            `
          });
        }
      } catch (emailError) {
        console.error('Email error:', emailError.message);
        // Don't fail the request if email fails
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Donation intent recorded. Please complete your bank transfer.',
      data: {
        referenceId: donationRecord.id,
        amount: donationRecord.amount,
        bankDetails: {
          bankName: process.env.BANK_NAME || 'First Bank of Nigeria',
          accountName: 'Touching Life Initiative',
          accountNumber: process.env.ACCOUNT_NUMBER || '0000000000'
        }
      }
    });

  } catch (error) {
    console.error('Donate API error:', error);
    return res.status(500).json({ success: false, error: 'Server error. Please try again.' });
  }
};
