// test-waitlist.js
// Local integration test for the waitlist serverless function.
// Loads .env, then calls the Resend API exactly the way api/waitlist.js does.
// Run with: node test-waitlist.js [email-to-simulate-submission-from]

const fs = require('node:fs');
const path = require('node:path');

const ENV_PATH = path.join(__dirname, '.env');

function loadEnv() {
  if (!fs.existsSync(ENV_PATH)) {
    console.error('✗ .env not found at', ENV_PATH);
    process.exit(1);
  }
  const text = fs.readFileSync(ENV_PATH, 'utf8');
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

function mask(key) {
  if (!key) return '(empty)';
  if (key.length <= 8) return '***';
  return key.slice(0, 4) + '…' + key.slice(-4);
}

(async () => {
  loadEnv();

  const apiKey = process.env.RESEND_API_KEY;
  const teamEmail = process.env.TEAM_EMAIL;
  const fromEmail = process.env.FROM_EMAIL || 'onboarding@resend.dev';

  console.log('--- env ---');
  console.log('RESEND_API_KEY :', mask(apiKey));
  console.log('TEAM_EMAIL     :', teamEmail);
  console.log('FROM_EMAIL     :', fromEmail);
  console.log();

  if (!apiKey || !teamEmail) {
    console.error('✗ RESEND_API_KEY and TEAM_EMAIL must be set in .env');
    process.exit(1);
  }

  const submitterEmail = process.argv[2] || 'founder@yourcompany.ai';
  const submittedAt = new Date().toISOString();
  const testEmailHtml = `<!DOCTYPE html><html><body style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; padding: 24px; color: #1a1a1a;">
    <div style="max-width: 480px; margin: 0 auto; background: #ffffff; border: 1px solid #e5e5e5; border-radius: 10px; padding: 28px;">
      <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.12em; color: #888; margin-bottom: 8px;">AgentX · Waitlist (TEST)</div>
      <h2 style="margin: 0 0 20px; font-size: 18px;">New signup (test email)</h2>
      <table style="border-collapse: collapse; font-size: 14px; width: 100%;">
        <tr><td style="padding: 8px 0; color: #666; width: 80px;">Email</td><td style="padding: 8px 0;"><strong>${submitterEmail}</strong></td></tr>
        <tr><td style="padding: 8px 0; color: #666;">Time</td><td style="padding: 8px 0;">${submittedAt}</td></tr>
        <tr><td style="padding: 8px 0; color: #666;">Source</td><td style="padding: 8px 0;">local test script</td></tr>
      </table>
      <p style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #eee; color: #888; font-size: 12px;">
        If you got this, the Resend integration is wired up correctly.
      </p>
    </div>
  </body></html>`;

  console.log('--- request ---');
  console.log('POST https://api.resend.com/emails');
  console.log('  from : AgentX Waitlist <' + fromEmail + '>');
  console.log('  to   : ' + teamEmail);
  console.log('  reply_to : ' + submitterEmail);
  console.log('  subject  : Test: AgentX waitlist integration');
  console.log();

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: `AgentX Waitlist <${fromEmail}>`,
        to: teamEmail,
        reply_to: submitterEmail,
        subject: 'Test: AgentX waitlist integration',
        html: testEmailHtml,
        text: `TEST EMAIL\n\nThis is a test of the AgentX waitlist integration.\nIf you got this, Resend is wired up correctly.\n\nSimulated submitter: ${submitterEmail}\nTime: ${submittedAt}`,
      }),
    });

    const responseText = await response.text();
    console.log('--- response ---');
    console.log('HTTP', response.status);
    console.log(responseText);
    console.log();

    if (response.ok) {
      let parsed;
      try { parsed = JSON.parse(responseText); } catch {}
      console.log('✓ Test email sent.');
      if (parsed?.id) console.log('  Resend message id:', parsed.id);
      console.log('  Check ' + teamEmail + ' (and spam folder) for the test message.');
      process.exit(0);
    } else {
      console.log('✗ Resend rejected the request.');
      let parsed;
      try { parsed = JSON.parse(responseText); } catch {}
      const msg = parsed?.message || parsed?.error || responseText;
      console.log('  Error:', msg);
      console.log('\nCommon fixes:');
      console.log('  - Verify the sending domain in Resend → Domains (if FROM_EMAIL is custom).');
      console.log('  - For local-only testing, set FROM_EMAIL=onboarding@resend.dev in .env.');
      console.log('  - Confirm RESEND_API_KEY starts with re_ and is active in Resend → API Keys.');
      process.exit(1);
    }
  } catch (err) {
    console.error('✗ Network/transport error:', err.message || err);
    process.exit(2);
  }
})();