import { NextRequest, NextResponse } from 'next/server';
import { uploadDocument, logActivity, getApplicationByToken } from '@/lib/onboardingApi';
import type { DocumentType } from '@/types/onboarding';

export async function POST(req: NextRequest) {
    try {
        const formData = await req.formData();
        const token = formData.get('token') as string;
        const docType = formData.get('docType') as DocumentType;
        const file = formData.get('file') as File;

        if (!token || !docType || !file) {
            return NextResponse.json({ error: 'token, docType, and file are required' }, { status: 400 });
        }

        // Validate token
        const app = await getApplicationByToken(token);
        if (!app) {
            return NextResponse.json({ error: 'Invalid token' }, { status: 403 });
        }

        const doc = await uploadDocument(app.id, docType, file);

        await logActivity(app.id, `document_uploaded_${docType}`, {
            doc_type: docType,
            file_name: file.name,
            file_size: file.size,
        });

        return NextResponse.json(doc);
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
