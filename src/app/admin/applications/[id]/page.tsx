'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
    ApplicationType,
    ApplicationTypeLabels,
    ApplicationStatus,
    ApplicationStatusLabels,
    DocumentType,
    DocumentTypeLabels,
    type OnboardingApplication,
    type OnboardingActivityLog,
} from '@/types/onboarding';
import AdminShell from '../../AdminShell';

interface DocWithUrl {
    id: number;
    document_type: DocumentType;
    original_name: string | null;
    file_size: number | null;
    uploaded_at: string;
    signedUrl?: string | null;
}

export default function AdminApplicationDetailPage() {
    const { id } = useParams<{ id: string }>();
    const router = useRouter();
    const [app, setApp] = useState<OnboardingApplication | null>(null);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [notes, setNotes] = useState('');
    const [statusMsg, setStatusMsg] = useState('');

    const getSecret = useCallback(() => {
        if (typeof window === 'undefined') return '';
        return sessionStorage.getItem('admin_secret') || '';
    }, []);

    useEffect(() => {
        const secret = getSecret();
        if (!secret) { router.push('/admin'); return; }

        (async () => {
            try {
                const res = await fetch(`/api/admin/applications/${id}`, {
                    headers: { 'x-admin-secret': secret },
                });
                if (!res.ok) { router.push('/admin/dashboard'); return; }
                const data = await res.json();
                setApp(data);
                setNotes(data.admin_notes || '');
            } catch {
                router.push('/admin/dashboard');
            } finally {
                setLoading(false);
            }
        })();
    }, [id, router, getSecret]);

    const handleAction = async (status: ApplicationStatus) => {
        const secret = getSecret();
        setActionLoading(true);
        setStatusMsg('');
        try {
            const res = await fetch('/api/admin/applications', {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'x-admin-secret': secret,
                },
                body: JSON.stringify({
                    id: Number(id),
                    status,
                    admin_notes: notes,
                }),
            });
            if (!res.ok) throw new Error('Failed to update');
            setApp((prev) => prev ? { ...prev, status, admin_notes: notes } : prev);
            setStatusMsg(`Application ${status === 'approved' ? 'approved' : 'rejected'} successfully.`);
        } catch {
            setStatusMsg('Failed to update application.');
        } finally {
            setActionLoading(false);
        }
    };

    if (loading) {
        return (
            <AdminShell>
                <div className="flex items-center justify-center" style={{ minHeight: 'calc(100vh - 52px)' }}>
                    <div className="w-10 h-10 rounded-full border-4 border-[var(--accent)] border-t-transparent animate-spin" />
                </div>
            </AdminShell>
        );
    }

    if (!app) return <AdminShell><div /></AdminShell>;

    const docs = (app.documents || []) as DocWithUrl[];
    const logs = (app.activity_logs || []) as OnboardingActivityLog[];

    const formatLogAction = (log: OnboardingActivityLog) => {
        const { action, details } = log;

        if (action === 'application_created') return 'Started the application process';
        if (action === 'application_completed') return 'Finalized and submitted the entire application';
        if (action === 'first_reminder_sent') return 'System sent the first 48-hour reminder email';
        if (action === 'subsequent_reminder_sent') return 'System sent a daily follow-up reminder email';

        if (action.startsWith('document_uploaded_')) {
            const type = action.replace('document_uploaded_', '') as DocumentType;
            return `Uploaded: ${DocumentTypeLabels[type] || type}`;
        }

        if (action.startsWith('status_changed_to_')) {
            const status = action.replace('status_changed_to_', '');
            return `Application ${status}`;
        }

        if (action.startsWith('step_saved_')) {
            return `Saved progress on step ${Number(action.split('_').pop()) + 1}`;
        }

        return action.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    };

    return (
        <AdminShell>
            <div className="px-6 py-8 max-w-6xl space-y-8">
                {/* Page Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <button onClick={() => router.push('/admin/applications')} className="btn btn-ghost btn-sm">
                            ← Back
                        </button>
                        <h1 className="text-2xl font-bold">Application #{app.id}</h1>
                    </div>
                    <span className={`badge badge-${app.status}`}>
                        {ApplicationStatusLabels[app.status as ApplicationStatus]}
                    </span>
                </div>
                {/* Applicant Info */}
                <div className="grid md:grid-cols-2 gap-6">
                    <div className="card animate-fade-in">
                        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted mb-4">Applicant Info</h3>
                        <div className="space-y-3">
                            {[
                                { label: 'Name', value: app.name },
                                { label: 'Email', value: app.email },
                                { label: 'Phone', value: app.phone },
                                { label: 'Type', value: ApplicationTypeLabels[app.application_type as ApplicationType] },
                                { label: 'Created', value: new Date(app.created_at).toLocaleString() },
                                { label: 'Completed', value: app.completed_at ? new Date(app.completed_at).toLocaleString() : '—' },
                                { label: 'Reminders Sent', value: String(app.reminder_count) },
                            ].map((item) => (
                                <div key={item.label} className="flex justify-between text-sm">
                                    <span className="text-muted">{item.label}</span>
                                    <span className="font-medium">{item.value}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Admin Actions */}
                    <div className="card animate-fade-in">
                        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted mb-4">Admin Actions</h3>
                        <div className="space-y-4">
                            <div>
                                <label htmlFor="admin-notes">Notes</label>
                                <textarea
                                    id="admin-notes"
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    rows={4}
                                    placeholder="Add internal notes…"
                                />
                            </div>

                            {statusMsg && (
                                <div className={`p-3 rounded-lg text-sm ${statusMsg.includes('success') ? 'bg-[var(--success-soft)] text-success' : 'bg-[var(--danger-soft)] text-danger'}`}>
                                    {statusMsg}
                                </div>
                            )}

                            <div className="flex gap-3">
                                <button
                                    onClick={() => handleAction(ApplicationStatus.Approved)}
                                    disabled={actionLoading || app.status === 'approved'}
                                    className="btn btn-success btn-sm flex-1"
                                >
                                    ✓ Approve
                                </button>
                                <button
                                    onClick={() => handleAction(ApplicationStatus.Rejected)}
                                    disabled={actionLoading || app.status === 'rejected'}
                                    className="btn btn-danger btn-sm flex-1"
                                >
                                    ✕ Reject
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Documents */}
                <div className="card animate-fade-in">
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-muted mb-4">
                        Documents ({docs.length})
                    </h3>
                    {docs.length === 0 ? (
                        <p className="text-muted text-sm">No documents uploaded yet.</p>
                    ) : (
                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            {docs.map((doc) => (
                                <div key={doc.id} className="p-4 bg-[var(--bg-elevated)] rounded-xl border border-[var(--border-subtle)] flex items-start gap-3">
                                    <div className="w-10 h-10 rounded-lg bg-[var(--accent-soft)] flex items-center justify-center shrink-0">
                                        <svg className="w-5 h-5 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                                        </svg>
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm font-medium truncate">
                                            {DocumentTypeLabels[doc.document_type as DocumentType]}
                                        </p>
                                        <p className="text-xs text-muted truncate">{doc.original_name}</p>
                                        <p className="text-xs text-muted">
                                            {doc.file_size ? `${(doc.file_size / 1024).toFixed(1)} KB` : ''} · {new Date(doc.uploaded_at).toLocaleDateString()}
                                        </p>
                                        {doc.signedUrl && (
                                            <a
                                                href={doc.signedUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-xs text-accent hover:underline mt-1 inline-block"
                                            >
                                                Download ↗
                                            </a>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Activity Log */}
                <div className="card animate-fade-in">
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-muted mb-4">
                        Activity Log ({logs.length})
                    </h3>
                    {logs.length === 0 ? (
                        <p className="text-muted text-sm">No activity recorded yet.</p>
                    ) : (
                        <div className="space-y-0">
                            {logs
                                .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                                .map((log) => (
                                    <div key={log.id} className="timeline-item">
                                        <div className="timeline-dot" />
                                        <div className="flex-1">
                                            <p className="text-sm font-medium">
                                                {formatLogAction(log)}
                                            </p>
                                            <div className="flex items-center gap-2 mt-0.5">
                                                <span className={`text-[10px] px-1.5 py-0.5 rounded uppercase font-bold tracking-wider ${log.actor === 'admin' ? 'bg-purple-500/20 text-purple-400' : 'bg-blue-500/20 text-blue-400'}`}>
                                                    {log.actor}
                                                </span>
                                                <span className="text-xs text-muted">
                                                    {new Date(log.created_at).toLocaleString()}
                                                </span>
                                            </div>
                                            {log.details && Object.keys(log.details).length > 0 && (
                                                <div className="mt-2 text-xs text-secondary bg-[var(--bg-primary)] p-3 rounded-lg border border-[var(--border-subtle)]">
                                                    {log.action.includes('status_changed') && (log.details as any).admin_notes && (
                                                        <p className="italic">"{(log.details as any).admin_notes}"</p>
                                                    )}
                                                    {log.action.includes('document_uploaded') && (
                                                        <div className="flex items-center gap-2">
                                                            <svg className="w-3.5 h-3.5 text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                                                            </svg>
                                                            <span>{(log.details as any).file_name} ({Math.round((log.details as any).file_size / 1024)} KB)</span>
                                                        </div>
                                                    )}
                                                    {log.action === 'application_created' && (log.details as any).application_type && (
                                                        <p className="text-muted mt-1">Type: <span className="text-secondary font-medium uppercase">{(log.details as any).application_type.replace('_', ' ')}</span></p>
                                                    )}
                                                    {log.action.includes('step_saved') && (log.details as any).step !== undefined && (
                                                        <p className="text-muted mt-1">Advanced to step <span className="text-secondary font-medium">{(log.details as any).step + 1}</span></p>
                                                    )}
                                                    {!log.action.includes('status_changed') &&
                                                        !log.action.includes('document_uploaded') &&
                                                        !log.action.includes('step_saved') &&
                                                        !log.action.includes('application_created') && (
                                                            <pre className="opacity-70 mt-1">{JSON.stringify(log.details, null, 2)}</pre>
                                                        )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                        </div>
                    )}
                </div>
            </div>
        </AdminShell>
    );
}
