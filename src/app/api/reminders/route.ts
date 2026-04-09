import { NextRequest, NextResponse } from 'next/server';
import { getApplicationsNeedingReminder, markReminderSent } from '@/lib/onboardingApi';
import { sendReminderEmail } from '@/lib/emailApi';

// This route is called by a cron job (pg_cron → Edge Function, or Vercel Cron, etc.)
// Protected by a secret header: x-cron-secret
export async function POST(req: NextRequest) {
    const secret = req.headers.get('x-cron-secret');
    if (secret !== process.env.ADMIN_SECRET) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const apps = await getApplicationsNeedingReminder();
    let sent = 0;

    for (const app of apps) {
        const isFirst = !app.first_reminder_sent_at;
        try {
            await sendReminderEmail(app.email, app.name, app.resume_token, isFirst);
            await markReminderSent(app.id, isFirst);
            sent++;
        } catch (err) {
            console.error(`Failed to send reminder for app ${app.id}:`, err);
        }
    }

    return NextResponse.json({ processed: apps.length, sent });
}
