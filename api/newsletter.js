// api/newsletter.js — Newsletter Subscription

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { email, name } = req.body;

    if (!email) return res.status(400).json({ success: false, error: 'Email is required.' });

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ success: false, error: 'Invalid email address.' });
    }

    // Send welcome email if configured
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      try {
        const nodemailer = require('nodemailer');
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST || 'smtp.gmail.com',
          port: 587, secure: false,
          auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
        });

        await transporter.sendMail({
          from: `"Touching Life Initiative" <${process.env.EMAIL_USER}>`,
          to: email,
          subject: 'Welcome to the Touching Life community!',
          html: `
            <div style="font-family:sans-serif;max-width:600px;margin:0 auto;background:#1A3D2B;padding:40px;border-radius:8px;">
              <h1 style="color:#F5EFE0;font-size:28px;">Welcome${name ? ', ' + name : ''}!</h1>
              <p style="color:rgba(245,239,224,0.7);line-height:1.8;">You're now part of the Touching Life community. You'll receive updates on our projects, fund tracker reports, and impact stories.</p>
              <div style="background:rgba(212,168,67,0.15);border:1px solid rgba(212,168,67,0.3);padding:16px;border-radius:4px;margin:20px 0;">
                <p style="color:#D4A843;margin:0;font-weight:bold;">Our Transparency Promise</p>
                <p style="color:rgba(245,239,224,0.7);margin:8px 0 0;font-size:14px;">Every naira is tracked. Every project is documented. You'll always know where your support goes.</p>
              </div>
              <p style="color:rgba(245,239,224,0.4);font-size:12px;margin-top:24px;">You can unsubscribe at any time. | Touching Life Initiative | touchinglife.org</p>
            </div>
          `
        });

        // Notify admin
        await transporter.sendMail({
          from: `"Touching Life Website" <${process.env.EMAIL_USER}>`,
          to: process.env.ADMIN_EMAIL || process.env.EMAIL_USER,
          subject: `📧 New Newsletter Subscriber: ${email}`,
          text: `New subscriber: ${name || 'Anonymous'} <${email}> at ${new Date().toISOString()}`
        });
      } catch (emailError) {
        console.error('Newsletter email error:', emailError.message);
      }
    }

    return res.status(200).json({
      success: true,
      message: 'You have been subscribed successfully!'
    });

  } catch (error) {
    console.error('Newsletter API error:', error);
    return res.status(500).json({ success: false, error: 'Server error.' });
  }
};
