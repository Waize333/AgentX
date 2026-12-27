// Vercel serverless function: POST /api/waitlist
// Sends two emails through Resend: the request to you, and a confirmation to the buyer.
//
// Set these in Vercel, Project, Settings, Environment Variables:
//   RESEND_API_KEY   your Resend API key (re_...)
//   TEAM_EMAIL       the inbox that should receive requests
//   FROM_EMAIL       a sender on your verified Resend domain, e.g. agentx@fornextltd.com.
//                    Without it only you get an email: Resend's shared test sender
//                    cannot write to buyers.
//   REPLY_EMAIL      optional: where a buyer's reply goes. Default: info@fornextltd.com

const { createHash } = require('node:crypto');

const PLANS = ['Pilot', 'Team', 'Business', 'Your servers'];
const TEST_SENDER = 'onboarding@resend.dev';

async function send(apiKey, message, idempotencyKey) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      ...(idempotencyKey && { 'Idempotency-Key': idempotencyKey }),
    },
    body: JSON.stringify(message),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) console.error('Resend API error', response.status, await response.text());
  return response;
}

// Anyone can type anyone's address into a public form, so this email never repeats
// free text: only a plan from our own list, and a name reduced to plain letters.
function confirmation(name, plan) {
  const first = (name.match(/^[\p{L}\p{M}'’-]{1,30}(?=\s|$)/u) || [''])[0];
  const hello = first ? `Hello ${first},` : 'Hello,';
  const about = PLANS.includes(plan) ? `You asked about: ${plan}` : '';
  const lines = [
    'Thank you for your interest in AgentX. We have your request, and one of us will reply to you by email.',
    'It would help to have two things ready: a list of what your agent can do today, and the one action you would least like it to get wrong.',
    'You can reply to this email if you want to add anything.',
  ];
  const end = 'If you did not ask for this, someone may have typed your address by mistake. You can ignore this email.';
  const p = (t, css = '') => `<p style="margin:0 0 16px;${css}">${escape(t)}</p>`;
  return {
    subject: 'We have your AgentX request',
    html: `<!DOCTYPE html><html lang="en"><body style="margin:0;padding:24px;background:#ffc914;color:#0b0b0b;font:16px/1.55 Helvetica,Arial,sans-serif"><div style="max-width:520px;margin:0 auto;background:#ffffff;padding:32px"><p style="margin:0 0 28px;font-weight:bold;font-size:20px;letter-spacing:5px">AGENTX</p>${p(hello)}${about ? p(about, 'font-weight:bold') : ''}${lines.map((t) => p(t)).join('')}${p('The AgentX team at Fornext')}${p(end, 'margin-top:28px;padding-top:16px;border-top:1px solid #0b0b0b;font-size:13px')}</div></body></html>`,
    text: [hello, about, ...lines, 'The AgentX team at Fornext', end].filter(Boolean).join('\n\n'),
  };
}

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
  const fromEmail = process.env.FROM_EMAIL || TEST_SENDER;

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
    const response = await send(apiKey, {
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
    });

    if (!response.ok) return res.status(502).json({ error: 'Failed to send notification email.' });

    // Your copy is already sent, so a problem with the buyer's copy must not fail the request.
    let confirmed = false;
    if (fromEmail === TEST_SENDER) {
      console.warn('FROM_EMAIL is not set, so the buyer gets no confirmation');
    } else {
      try {
        // Resend sends a given key once in 24 hours, so one address cannot be flooded.
        const key = `agentx-confirm-${createHash('sha256').update(email.toLowerCase()).digest('hex')}`;
        const copy = await send(apiKey, {
          from: `AgentX <${fromEmail}>`,
          to: email,
          reply_to: process.env.REPLY_EMAIL || 'info@fornextltd.com',
          ...confirmation(name, plan),
        }, key);
        confirmed = copy.ok;
      } catch (err) {
        console.error('buyer confirmation failed', err);
      }
    }
    return res.status(200).json({ success: true, confirmed });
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
