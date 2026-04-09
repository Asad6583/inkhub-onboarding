import type { OnboardingApplication } from '@/types/onboarding';

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3001';
const MELISSA_EMAIL = process.env.MELISSA_EMAIL ?? 'melissa@yourtattoshop.com';
const FROM_EMAIL = 'onboarding@yourtattoshop.com';

async function sendEmail(to: string, subject: string, html: string): Promise<void> {
    if (!RESEND_API_KEY || RESEND_API_KEY === 'your-resend-api-key-here') {
        console.log(`[EMAIL SKIPPED — no RESEND_API_KEY] To: ${to} | Subject: ${subject}`);
        return;
    }

    const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${RESEND_API_KEY}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ from: FROM_EMAIL, to, subject, html }),
    });

    if (!res.ok) {
        const text = await res.text();
        console.error('Resend error:', text);
    }
}

// ── Email Templates ─────────────────────────────────────────────

export async function sendApplicationLink(
    email: string,
    name: string,
    token: string,
): Promise<void> {
    const link = `${APP_URL}/apply/${token}`;
    await sendEmail(
        email,
        'Complete Your Onboarding — Tattoo Shop',
        `
    <div style="font-family:sans-serif;max-width:600px;margin:auto">
      <h2 style="color:#7c3aed">Welcome, ${name}! 🎨</h2>
      <p>Thank you for starting your application. Click the button below to complete your onboarding documents.</p>
      <p style="text-align:center;margin:32px 0">
        <a href="${link}" style="background:#7c3aed;color:white;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:bold">
          Continue My Application
        </a>
      </p>
      <p style="color:#666;font-size:14px">Or copy this link: <a href="${link}">${link}</a></p>
      <p style="color:#666;font-size:14px">This link is unique to you and saves your progress. You can return to it anytime.</p>
    </div>
    `,
    );
}

export async function sendCompletionNotification(
    app: OnboardingApplication,
): Promise<void> {
    const adminLink = `${APP_URL}/admin/applications/${app.id}`;
    await sendEmail(
        MELISSA_EMAIL,
        `New Completed Application: ${app.name} (${app.application_type.replace('_', ' ')})`,
        `
    <div style="font-family:sans-serif;max-width:600px;margin:auto">
      <h2 style="color:#059669">✅ New Application Completed</h2>
      <table style="width:100%;border-collapse:collapse">
        <tr><td style="padding:8px;color:#666">Name</td><td style="padding:8px;font-weight:bold">${app.name}</td></tr>
        <tr><td style="padding:8px;color:#666">Email</td><td style="padding:8px">${app.email}</td></tr>
        <tr><td style="padding:8px;color:#666">Phone</td><td style="padding:8px">${app.phone}</td></tr>
        <tr><td style="padding:8px;color:#666">Type</td><td style="padding:8px">${app.application_type.replace(/_/g, ' ')}</td></tr>
        <tr><td style="padding:8px;color:#666">Submitted</td><td style="padding:8px">${new Date().toLocaleString()}</td></tr>
      </table>
      <p style="text-align:center;margin:32px 0">
        <a href="${adminLink}" style="background:#059669;color:white;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:bold">
          Review Application
        </a>
      </p>
    </div>
    `,
    );
}

export async function sendReminderEmail(
    email: string,
    name: string,
    token: string,
    isFirst: boolean,
): Promise<void> {
    const link = `${APP_URL}/apply/${token}`;
    const subject = isFirst
        ? 'Reminder: Complete Your Onboarding Application'
        : 'Final Reminder: Your Application is Waiting';

    await sendEmail(
        email,
        subject,
        `
    <div style="font-family:sans-serif;max-width:600px;margin:auto">
      <h2 style="color:#7c3aed">Hi ${name},</h2>
      <p>${isFirst
            ? "We noticed you haven't finished your onboarding application. It only takes a few minutes!"
            : "This is a friendly nudge — your application is still incomplete. Please finish it at your earliest convenience."
        }</p>
      <p style="text-align:center;margin:32px 0">
        <a href="${link}" style="background:#7c3aed;color:white;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:bold">
          Resume My Application
        </a>
      </p>
      <p style="color:#666;font-size:14px">Link: <a href="${link}">${link}</a></p>
    </div>
    `,
    );
}
