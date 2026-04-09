import { NextRequest, NextResponse } from 'next/server';
import { updateApplicationProgress, logActivity } from '@/lib/onboardingApi';
import { sendCompletionNotification } from '@/lib/emailApi';
import { getApplicationByToken } from '@/lib/onboardingApi';
import {
    ApplicationStatus,
    type OnboardingApplication,
} from '@/types/onboarding';

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ token: string }> },
) {
    try {
        const { token } = await params;
        const app = await getApplicationByToken(token);
        if (!app) {
            return NextResponse.json({ error: 'Application not found' }, { status: 404 });
        }
        return NextResponse.json(app);
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}

export async function PATCH(
    req: NextRequest,
    { params }: { params: Promise<{ token: string }> },
) {
    try {
        const { token } = await params;
        const body = await req.json();
        const { step, action } = body;

        const app = await getApplicationByToken(token);
        if (!app) {
            return NextResponse.json({ error: 'Application not found' }, { status: 404 });
        }

        const isComplete = action === 'complete';
        const status: ApplicationStatus = isComplete
            ? ApplicationStatus.Completed
            : ApplicationStatus.InProgress;

        const extra: Partial<OnboardingApplication> = {};
        if (isComplete) extra.completed_at = new Date().toISOString();

        await updateApplicationProgress(token, step, status, extra);

        // Log step progress
        await logActivity(
            app.id,
            isComplete ? 'application_completed' : `step_saved_${step}`,
            { step, status },
            'applicant',
        );

        // Notify Melissa on completion
        if (isComplete) {
            await sendCompletionNotification({ ...app, status: ApplicationStatus.Completed });

            // Mark notification sent
            const { getAdminClient } = await import('@/lib/supabase');
            await getAdminClient()
                .from('onboarding_applications')
                .update({ notified_melissa_at: new Date().toISOString() })
                .eq('id', app.id);
        }

        return NextResponse.json({ ok: true });
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
