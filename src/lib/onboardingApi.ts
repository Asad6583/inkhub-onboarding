import { supabase, getAdminClient } from './supabase';
import type {
    OnboardingApplication,
    OnboardingDocument,
    OnboardingActivityLog,
    CreateApplicationPayload,
    DocumentType,
    ApplicationStatus,
} from '@/types/onboarding';

// ── Applications ────────────────────────────────────────────────

export async function createApplication(
    payload: CreateApplicationPayload,
): Promise<OnboardingApplication> {
    const admin = getAdminClient();
    const { data, error } = await admin
        .from('onboarding_applications')
        .insert(payload)
        .select()
        .single();

    if (error) throw new Error(error.message);
    return data as OnboardingApplication;
}

export async function getApplicationByToken(
    token: string,
): Promise<OnboardingApplication | null> {
    const admin = getAdminClient();
    const { data, error } = await admin
        .from('onboarding_applications')
        .select(`*, documents:onboarding_documents(*), activity_logs:onboarding_activity_logs(*)`)
        .eq('resume_token', token)
        .single();

    if (error) return null;
    return data as OnboardingApplication;
}

export async function findApplicationByEmailAndType(
    email: string,
    type: string,
): Promise<OnboardingApplication | null> {
    const admin = getAdminClient();
    const { data, error } = await admin
        .from('onboarding_applications')
        .select('*')
        .eq('email', email)
        .eq('application_type', type)
        // We look for any active or pending application. 
        // If they were rejected, maybe we allow them to re-apply later? 
        // For now, let's block if ANY application exists.
        .single();

    if (error) return null;
    return data as OnboardingApplication;
}

export async function updateApplicationProgress(
    token: string,
    step: number,
    status: ApplicationStatus,
    extra: Partial<OnboardingApplication> = {},
): Promise<void> {
    const admin = getAdminClient();
    const { error } = await admin
        .from('onboarding_applications')
        .update({ progress_step: step, status, ...extra })
        .eq('resume_token', token);

    if (error) throw new Error(error.message);
}

// ── Documents ───────────────────────────────────────────────────

export async function uploadDocument(
    applicationId: number,
    docType: DocumentType,
    file: File,
): Promise<OnboardingDocument> {
    const admin = getAdminClient();
    const ext = file.name.split('.').pop();
    const path = `${applicationId}/${docType}.${ext}`;

    // Upload to Supabase Storage
    const { error: uploadError } = await admin.storage
        .from('onboarding-docs')
        .upload(path, file, { upsert: true });

    if (uploadError) throw new Error(uploadError.message);

    // Upsert document record
    const { data, error } = await admin
        .from('onboarding_documents')
        .upsert(
            {
                application_id: applicationId,
                document_type: docType,
                storage_path: path,
                original_name: file.name,
                file_size: file.size,
            },
            { onConflict: 'application_id,document_type' },
        )
        .select()
        .single();

    if (error) throw new Error(error.message);
    return data as OnboardingDocument;
}

export async function getDocumentUrl(path: string): Promise<string> {
    const { data, error } = await supabase.storage
        .from('onboarding-docs')
        .createSignedUrl(path, 3600); // 1 hour

    if (error) throw new Error(error.message);
    return data.signedUrl;
}

// ── Activity Logs ───────────────────────────────────────────────

export async function logActivity(
    applicationId: number,
    action: string,
    details: Record<string, unknown> = {},
    actor: 'applicant' | 'admin' = 'applicant',
): Promise<void> {
    const admin = getAdminClient();
    await admin.from('onboarding_activity_logs').insert({
        application_id: applicationId,
        action,
        details,
        actor,
    });
}

// ── Admin APIs (server-side, uses service role) ─────────────────

export async function getAllApplications(): Promise<OnboardingApplication[]> {
    const admin = getAdminClient();
    const { data, error } = await admin
        .from('onboarding_applications')
        .select('*, documents:onboarding_documents(*), activity_logs:onboarding_activity_logs(*)')
        .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return data as OnboardingApplication[];
}

export async function getApplicationById(id: number): Promise<OnboardingApplication | null> {
    const admin = getAdminClient();
    const { data, error } = await admin
        .from('onboarding_applications')
        .select('*, documents:onboarding_documents(*), activity_logs:onboarding_activity_logs(*)')
        .eq('id', id)
        .single();

    if (error) return null;
    return data as OnboardingApplication;
}

export async function updateApplicationStatus(
    id: number,
    status: ApplicationStatus,
    adminNotes?: string,
): Promise<void> {
    const admin = getAdminClient();
    const update: Partial<OnboardingApplication> = { status };
    if (adminNotes !== undefined) update.admin_notes = adminNotes;

    const { error } = await admin
        .from('onboarding_applications')
        .update(update)
        .eq('id', id);

    if (error) throw new Error(error.message);
}

export async function getApplicationsNeedingReminder(): Promise<OnboardingApplication[]> {
    const admin = getAdminClient();
    const now = new Date();
    const fortyEightHoursAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000).toISOString();
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();

    // First reminder: created > 48h ago, no reminder sent yet
    const { data: first } = await admin
        .from('onboarding_applications')
        .select('*')
        .in('status', ['pending', 'in_progress'])
        .lt('created_at', fortyEightHoursAgo)
        .is('first_reminder_sent_at', null);

    // Subsequent reminders: last reminder > 24h ago
    const { data: subsequent } = await admin
        .from('onboarding_applications')
        .select('*')
        .in('status', ['pending', 'in_progress'])
        .not('first_reminder_sent_at', 'is', null)
        .lt('last_reminder_sent_at', twentyFourHoursAgo);

    return [...(first ?? []), ...(subsequent ?? [])] as OnboardingApplication[];
}

export async function markReminderSent(id: number, isFirst: boolean): Promise<void> {
    const admin = getAdminClient();
    const now = new Date().toISOString();
    const update: Record<string, unknown> = {
        last_reminder_sent_at: now,
        reminder_count: isFirst ? 1 : undefined,
    };
    if (isFirst) update.first_reminder_sent_at = now;

    await admin.from('onboarding_applications').update(update).eq('id', id);

    // Log the reminder
    await logActivity(
        id,
        isFirst ? 'first_reminder_sent' : 'subsequent_reminder_sent',
        { reminder_count: isFirst ? 1 : undefined },
        'admin',
    );

    // Increment reminder_count
    if (!isFirst) {
        await admin.rpc('increment_reminder_count' as any, { app_id: id });
    }
}
