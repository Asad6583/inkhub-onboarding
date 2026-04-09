// ═══════════════════════════════════════════════════════════════
// Onboarding — TypeScript Types
// ═══════════════════════════════════════════════════════════════

export enum ApplicationType {
    GuestArtist = 'guest_artist',
    TrialArtist = 'trial_artist',
    NewEmployee = 'new_employee',
}

export const ApplicationTypeLabels: Record<ApplicationType, string> = {
    [ApplicationType.GuestArtist]: 'Guest Artist',
    [ApplicationType.TrialArtist]: 'Trial Artist',
    [ApplicationType.NewEmployee]: 'New Employee',
};

export enum ApplicationStatus {
    Pending = 'pending',
    InProgress = 'in_progress',
    Completed = 'completed',
    Approved = 'approved',
    Rejected = 'rejected',
}

export const ApplicationStatusLabels: Record<ApplicationStatus, string> = {
    [ApplicationStatus.Pending]: 'Pending',
    [ApplicationStatus.InProgress]: 'In Progress',
    [ApplicationStatus.Completed]: 'Completed',
    [ApplicationStatus.Approved]: 'Approved',
    [ApplicationStatus.Rejected]: 'Rejected',
};

export const ApplicationStatusColors: Record<ApplicationStatus, string> = {
    [ApplicationStatus.Pending]: 'bg-zinc-500/20 text-zinc-400 border border-zinc-500/30',
    [ApplicationStatus.InProgress]: 'bg-blue-500/20 text-blue-400 border border-blue-500/30',
    [ApplicationStatus.Completed]: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
    [ApplicationStatus.Approved]: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30',
    [ApplicationStatus.Rejected]: 'bg-red-500/20 text-red-400 border border-red-500/30',
};

export enum DocumentType {
    W9 = 'w9',
    W4 = 'w4',
    I9 = 'i9',
    DirectDeposit = 'direct_deposit',
    BBP = 'bbp',
    TattooLicense = 'tattoo_license',
    StateLicense = 'state_license',
    IdUpload = 'id_upload',
    Signature = 'signature',
}

export const DocumentTypeLabels: Record<DocumentType, string> = {
    [DocumentType.W9]: 'W-9 Tax Form',
    [DocumentType.W4]: 'W-4 Tax Form',
    [DocumentType.I9]: 'I-9 Employment Eligibility',
    [DocumentType.DirectDeposit]: 'Direct Deposit Authorization',
    [DocumentType.BBP]: 'Bloodborne Pathogen (BBP) Certificate',
    [DocumentType.TattooLicense]: 'Tattoo License',
    [DocumentType.StateLicense]: 'State / County / City License Proof',
    [DocumentType.IdUpload]: 'Government ID (for I-9)',
    [DocumentType.Signature]: 'Electronic Signature',
};

// ── Step definitions ────────────────────────────────────────────

export type StepId =
    | 'tax_form'
    | 'i9'
    | 'direct_deposit'
    | 'bbp'
    | 'tattoo_license'
    | 'state_license'
    | 'id_upload'
    | 'signature';

export interface OnboardingStep {
    id: StepId;
    label: string;
    description: string;
    docType: DocumentType;
}

export const STEPS_BY_TYPE: Record<ApplicationType, OnboardingStep[]> = {
    [ApplicationType.GuestArtist]: [
        { id: 'tax_form', label: 'W-9 Tax Form', description: 'Complete and upload your W-9 federal tax form.', docType: DocumentType.W9 },
        { id: 'direct_deposit', label: 'Direct Deposit', description: 'Provide your bank details for direct deposit.', docType: DocumentType.DirectDeposit },
        { id: 'bbp', label: 'BBP Certificate', description: 'Upload your Bloodborne Pathogen training certificate.', docType: DocumentType.BBP },
        { id: 'state_license', label: 'License Proof', description: 'Upload your state, county, and/or city license proof.', docType: DocumentType.StateLicense },
        { id: 'signature', label: 'Electronic Signature', description: 'Sign below to confirm your application.', docType: DocumentType.Signature },
    ],
    [ApplicationType.TrialArtist]: [
        { id: 'tax_form', label: 'W-9 Tax Form', description: 'Complete and upload your W-9 federal tax form.', docType: DocumentType.W9 },
        { id: 'direct_deposit', label: 'Direct Deposit', description: 'Provide your bank details for direct deposit.', docType: DocumentType.DirectDeposit },
        { id: 'bbp', label: 'BBP Certificate', description: 'Upload your Bloodborne Pathogen training certificate.', docType: DocumentType.BBP },
        { id: 'state_license', label: 'License Proof', description: 'Upload your state, county, and/or city license proof.', docType: DocumentType.StateLicense },
        { id: 'signature', label: 'Electronic Signature', description: 'Sign below to confirm your application.', docType: DocumentType.Signature },
    ],
    [ApplicationType.NewEmployee]: [
        { id: 'tax_form', label: 'W-4 Tax Form', description: 'Complete and upload your W-4 withholding form.', docType: DocumentType.W4 },
        { id: 'i9', label: 'I-9 Form', description: 'Complete the I-9 Employment Eligibility form.', docType: DocumentType.I9 },
        { id: 'direct_deposit', label: 'Direct Deposit', description: 'Provide your bank details for direct deposit.', docType: DocumentType.DirectDeposit },
        { id: 'id_upload', label: 'Government ID', description: 'Upload a government-issued photo ID for I-9 verification.', docType: DocumentType.IdUpload },
        { id: 'signature', label: 'Electronic Signature', description: 'Sign below to confirm your application.', docType: DocumentType.Signature },
    ],
};

// ── DB record interfaces ────────────────────────────────────────

export interface OnboardingApplication {
    id: number;
    name: string;
    email: string;
    phone: string;
    application_type: ApplicationType;
    status: ApplicationStatus;
    progress_step: number;
    resume_token: string;
    admin_notes: string | null;
    first_reminder_sent_at: string | null;
    last_reminder_sent_at: string | null;
    reminder_count: number;
    completed_at: string | null;
    notified_melissa_at: string | null;
    created_at: string;
    updated_at: string;
    documents?: OnboardingDocument[];
    activity_logs?: OnboardingActivityLog[];
}

export interface OnboardingDocument {
    id: number;
    application_id: number;
    document_type: DocumentType;
    storage_path: string;
    original_name: string | null;
    file_size: number | null;
    uploaded_at: string;
}

export interface OnboardingActivityLog {
    id: number;
    application_id: number;
    action: string;
    details: Record<string, unknown> | null;
    actor: string;
    created_at: string;
}

export interface CreateApplicationPayload {
    name: string;
    email: string;
    phone: string;
    application_type: ApplicationType;
}

export interface OnboardingAttachment {
    id: number;
    title: string;
    description: string | null;
    file_name: string;
    storage_path: string;
    file_size: number | null;
    for_types: ApplicationType[];
    display_order: number;
    is_active: boolean;
    created_at: string;
    download_url?: string;
}
