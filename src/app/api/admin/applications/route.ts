import { NextRequest, NextResponse } from 'next/server';
import { getAllApplications, updateApplicationStatus, logActivity } from '@/lib/onboardingApi';
import type { ApplicationStatus } from '@/types/onboarding';

function isAdmin(req: NextRequest): boolean {
    const secret = req.headers.get('x-admin-secret');
    return secret === process.env.ADMIN_SECRET;
}

export async function GET(req: NextRequest) {
    if (!isAdmin(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const apps = await getAllApplications();
    return NextResponse.json(apps);
}

export async function PATCH(req: NextRequest) {
    if (!isAdmin(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { id, status, admin_notes } = body as {
        id: number;
        status: ApplicationStatus;
        admin_notes?: string;
    };

    await updateApplicationStatus(id, status, admin_notes);
    await logActivity(id, `status_changed_to_${status}`, { status, admin_notes }, 'admin');

    return NextResponse.json({ ok: true });
}
