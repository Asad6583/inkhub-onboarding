import { NextResponse } from 'next/server';
import { getAdminClient } from '@/lib/supabase';
import type { OnboardingAttachment } from '@/types/onboarding';

// GET /api/attachments — public: list active attachments with download URLs
export async function GET() {
    try {
        const admin = getAdminClient();

        const { data, error } = await admin
            .from('onboarding_attachments')
            .select('*')
            .eq('is_active', true)
            .order('display_order', { ascending: true });

        if (error) throw new Error(error.message);

        // Generate public URLs for each attachment
        const attachments: OnboardingAttachment[] = (data ?? []).map((att: OnboardingAttachment) => {
            const { data: urlData } = admin.storage
                .from('onboarding-attachments')
                .getPublicUrl(att.storage_path);

            return {
                ...att,
                download_url: urlData.publicUrl,
            };
        });

        return NextResponse.json(attachments);
    } catch (err: unknown) {
        return NextResponse.json(
            { error: err instanceof Error ? err.message : 'Failed to fetch attachments' },
            { status: 500 },
        );
    }
}
