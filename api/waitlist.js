// Vercel serverless function — POST /api/waitlist
// Sends a "new pilot request" notification email via Resend.
//
// Env vars to set in Vercel → Project → Settings → Environment Variables:
//   RESEND_API_KEY   your Resend API key (re_...)
//   TEAM_EMAIL       inbox you want notifications sent to (e.g. you@gmail.com)
//   FROM_EMAIL       verified sender in Resend. If unset, falls back to
//                    onboarding@resend.dev which works without domain verification
//                    but addresses it as "on behalf of Resend" on some clients.
//
// Adapt for other platforms:
//   Netlify:        move to /netlify/functions/waitlist.js, replace `module.exports`
//                   with `exports.handler = async (event, context) => {...}` and
//                   parse `event.body` instead of `req.body`.
//   Cloudflare Pages: move to /functions/api/waitlist.js and return a `Response`.

module.exports = async (req, res) => {
  // Same-origin only: the form is served from the same site, so no CORS headers.
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const field = (key, max) => (typeof body[key] === 'string' ? body[key].trim().slice(0, max) : '');
  const email = field('email', 200);
  const name = field('name', 100).replace(/[\r\n]+/g, ' ');
  const org = field('org', 120).replace(/[\r\n]+/g, ' ');
  const industry = field('industry', 80);
  const plan = field('plan', 40);
  const agent = field('agent', 1500);

  // Honeypot — bots fill hidden fields, humans don't. Silently succeed and drop.
  if (body.website) return res.status(200).json({ success: true });

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const teamEmail = process.env.TEAM_EMAIL;
  const fromEmail = process.env.FROM_EMAIL || 'onboarding@resend.dev';

  if (!apiKey) {
    console.error('RESEND_API_KEY is not set');
    return res.status(500).json({ error: 'Server is missing mail configuration.' });
  }
  if (!teamEmail) {
    console.error('TEAM_EMAIL is not set');
    return res.status(500).json({ error: 'Server is missing notification recipient.' });
  }

  const submittedAt = new Date().toISOString();
  const referer = (req.headers && req.headers.referer) || 'unknown';

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: `AgentX Website <${fromEmail}>`,
        to: teamEmail,
        reply_to: email,
        subject: `AgentX pilot request from ${name || email}`,
        html: `<!DOCTYPE html><html><body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; padding: 24px; color: #1a1a1a; background: #fafafa;">
          <div style="max-width: 480px; margin: 0 auto; background: #ffffff; border: 1px solid #e5e5e5; border-radius: 10px; padding: 28px;">
            <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.12em; color: #888; margin-bottom: 8px;">AgentX · Website</div>
            <h2 style="margin: 0 0 20px; font-size: 18px; font-weight: 600;">New pilot request</h2>
            <table style="border-collapse: collapse; font-size: 14px; width: 100%;">
              <tr><td style="padding: 8px 0; color: #666; width: 80px;">Email</td><td style="padding: 8px 0;"><strong>${escape(email)}</strong></td></tr>
              <tr><td style="padding: 8px 0; color: #666;">Name</td><td style="padding: 8px 0;">${escape(name)}</td></tr>
              <tr><td style="padding: 8px 0; color: #666;">Company</td><td style="padding: 8px 0;">${escape(org)}</td></tr>
              <tr><td style="padding: 8px 0; color: #666;">Plan</td><td style="padding: 8px 0;">${escape(plan)}</td></tr>
              <tr><td style="padding: 8px 0; color: #666;">Industry</td><td style="padding: 8px 0;">${escape(industry)}</td></tr>
              <tr><td style="padding: 8px 0; color: #666;">Agent</td><td style="padding: 8px 0; white-space: pre-wrap;">${escape(agent)}</td></tr>
              <tr><td style="padding: 8px 0; color: #666;">Time</td><td style="padding: 8px 0;">${submittedAt}</td></tr>
              <tr><td style="padding: 8px 0; color: #666;">Page</td><td style="padding: 8px 0; word-break: break-all;">${escape(referer)}</td></tr>
            </table>
            <p style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #eee; color: #888; font-size: 12px;">
              Reply directly to this email to reach the person who signed up.
            </p>
          </div>
        </body></html>`,
        text: `New AgentX pilot request\n\nName: ${name}\nEmail: ${email}\nCompany: ${org}\nPlan: ${plan}\nIndustry: ${industry}\nAgent: ${agent}\nTime: ${submittedAt}\nPage: ${referer}\n\nReply directly to this email to reach them.`,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Resend API error', response.status, errText);
      return res.status(502).json({ error: 'Failed to send notification email.' });
    }

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('waitlist handler error', err);
    return res.status(500).json({ error: 'Server error while sending email.' });
  }
};

function escape(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}