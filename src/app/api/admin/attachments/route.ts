import { NextRequest, NextResponse } from 'next/server';
import { getAdminClient } from '@/lib/supabase';

function isAuthorized(req: NextRequest): boolean {
    const secret = req.headers.get('x-admin-secret');
    return secret === process.env.ADMIN_SECRET;
}

// GET /api/admin/attachments — list all attachments (admin)
export async function GET(req: NextRequest) {
    if (!isAuthorized(req)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const admin = getAdminClient();
    const { data, error } = await admin
        .from('onboarding_attachments')
        .select('*')
        .order('display_order', { ascending: true });

    if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data);
}

// POST /api/admin/attachments — upload new attachment
export async function POST(req: NextRequest) {
    if (!isAuthorized(req)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const formData = await req.formData();
        const file = formData.get('file') as File;
        const title = formData.get('title') as string;
        const description = (formData.get('description') as string) || null;
        const forTypes = JSON.parse((formData.get('for_types') as string) || '[]');
        const displayOrder = parseInt((formData.get('display_order') as string) || '0', 10);

        if (!file || !title) {
            return NextResponse.json({ error: 'File and title are required' }, { status: 400 });
        }

        const admin = getAdminClient();
        const storagePath = `attachments/${Date.now()}_${file.name}`;

        // Upload to storage
        const { error: uploadError } = await admin.storage
            .from('onboarding-attachments')
            .upload(storagePath, file, { upsert: false });

        if (uploadError) throw new Error(uploadError.message);

        // Create record
        const { data, error } = await admin
            .from('onboarding_attachments')
            .insert({
                title,
                description,
                file_name: file.name,
                storage_path: storagePath,
                file_size: file.size,
                for_types: forTypes,
                display_order: displayOrder,
            })
            .select()
            .single();

        if (error) throw new Error(error.message);

        return NextResponse.json(data, { status: 201 });
    } catch (err: unknown) {
        return NextResponse.json(
            { error: err instanceof Error ? err.message : 'Failed to create attachment' },
            { status: 500 },
        );
    }
}
