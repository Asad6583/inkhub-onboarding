import { NextRequest, NextResponse } from 'next/server';
import { getApplicationById } from '@/lib/onboardingApi';
import { getDocumentUrl } from '@/lib/onboardingApi';

function isAdmin(req: NextRequest): boolean {
    const secret = req.headers.get('x-admin-secret');
    return secret === process.env.ADMIN_SECRET;
}

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> },
) {
    if (!isAdmin(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const app = await getApplicationById(Number(id));
    if (!app) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    // Generate signed URLs for all documents
    if (app.documents) {
        const docsWithUrls = await Promise.all(
            app.documents.map(async (doc) => {
                try {
                    const signedUrl = await getDocumentUrl(doc.storage_path);
                    return { ...doc, signedUrl };
                } catch {
                    return { ...doc, signedUrl: null };
                }
            }),
        );
        app.documents = docsWithUrls as typeof app.documents;
    }

    return NextResponse.json(app);
}
