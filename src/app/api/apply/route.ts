import { NextRequest, NextResponse } from 'next/server';
import { createApplication } from '@/lib/onboardingApi';
import { sendApplicationLink } from '@/lib/emailApi';
import { logActivity } from '@/lib/onboardingApi';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { name, email, phone, application_type } = body;

        if (!name || !email || !phone || !application_type) {
            return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
        }

        // Check for existing application with same email and type
        const { findApplicationByEmailAndType } = await import('@/lib/onboardingApi');
        const existing = await findApplicationByEmailAndType(email, application_type);

        if (existing) {
            return NextResponse.json({
                error: `An application for ${application_type.replace('_', ' ')} already exists with this email. Please check your inbox for the link to resume.`
            }, { status: 400 });
        }

        const app = await createApplication({ name, email, phone, application_type });

        // Send email with resume link
        await sendApplicationLink(email, name, app.resume_token);

        // Log creation
        await logActivity(app.id, 'application_created', { application_type }, 'applicant');

        return NextResponse.json({
            id: app.id,
            resume_token: app.resume_token,
            email,
        });
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
