import { NextRequest, NextResponse } from 'next/server';
import { getAdminClient } from '@/lib/supabase';

function isAuthorized(req: NextRequest): boolean {
    const secret = req.headers.get('x-admin-secret');
    return secret === process.env.ADMIN_SECRET;
}

// DELETE /api/admin/attachments/[id]
export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> },
) {
    if (!isAuthorized(req)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const { id } = await params;
        const admin = getAdminClient();

        // Get the record first to delete the file from storage
        const { data: attachment } = await admin
            .from('onboarding_attachments')
            .select('storage_path')
            .eq('id', parseInt(id, 10))
            .single();

        if (attachment?.storage_path) {
            await admin.storage
                .from('onboarding-attachments')
                .remove([attachment.storage_path]);
        }

        const { error } = await admin
            .from('onboarding_attachments')
            .delete()
            .eq('id', parseInt(id, 10));

        if (error) throw new Error(error.message);

        return NextResponse.json({ success: true });
    } catch (err: unknown) {
        return NextResponse.json(
            { error: err instanceof Error ? err.message : 'Failed to delete attachment' },
            { status: 500 },
        );
    }
}
