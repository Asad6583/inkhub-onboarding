'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ApplicationType, ApplicationTypeLabels, type OnboardingAttachment } from '@/types/onboarding';
import AdminShell from '../AdminShell';

export default function AdminAttachmentsPage() {
    const router = useRouter();
    const [attachments, setAttachments] = useState<OnboardingAttachment[]>([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [showForm, setShowForm] = useState(false);
    const fileRef = useRef<HTMLInputElement>(null);

    // Form state
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [displayOrder, setDisplayOrder] = useState('0');
    const [selectedFile, setSelectedFile] = useState<File | null>(null);

    const getSecret = useCallback(() => {
        if (typeof window === 'undefined') return '';
        return sessionStorage.getItem('admin_secret') || '';
    }, []);

    const fetchAttachments = useCallback(async () => {
        const secret = getSecret();
        if (!secret) { router.push('/admin'); return; }

        try {
            const res = await fetch('/api/admin/attachments', {
                headers: { 'x-admin-secret': secret },
            });
            if (!res.ok) { router.push('/admin'); return; }
            const data = await res.json();
            setAttachments(data);
        } catch {
            router.push('/admin');
        } finally {
            setLoading(false);
        }
    }, [router, getSecret]);

    useEffect(() => {
        const secret = getSecret();
        if (!secret) { router.push('/admin'); return; }
        fetchAttachments();
    }, [router, getSecret, fetchAttachments]);

    const resetForm = () => {
        setTitle('');
        setDescription('');
        setDisplayOrder('0');
        setSelectedFile(null);
        if (fileRef.current) fileRef.current.value = '';
    };

    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (!selectedFile || !title.trim()) {
            setError('Title and file are required.');
            return;
        }

        setUploading(true);
        try {
            const formData = new FormData();
            formData.append('file', selectedFile);
            formData.append('title', title.trim());
            formData.append('description', description.trim());
            formData.append('for_types', JSON.stringify([]));
            formData.append('display_order', displayOrder);

            const res = await fetch('/api/admin/attachments', {
                method: 'POST',
                headers: { 'x-admin-secret': getSecret() },
                body: formData,
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || 'Upload failed');
            }

            setSuccess('Attachment uploaded successfully!');
            resetForm();
            setShowForm(false);
            await fetchAttachments();
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Upload failed');
        } finally {
            setUploading(false);
        }
    };

    const handleDelete = async (id: number, fileName: string) => {
        if (!confirm(`Delete "${fileName}"? This cannot be undone.`)) return;
        setError('');
        setSuccess('');

        try {
            const res = await fetch(`/api/admin/attachments/${id}`, {
                method: 'DELETE',
                headers: { 'x-admin-secret': getSecret() },
            });

            if (!res.ok) throw new Error('Delete failed');

            setSuccess('Attachment deleted.');
            await fetchAttachments();
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Delete failed');
        }
    };


    const formatFileSize = (bytes: number | null) => {
        if (!bytes) return '—';
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1048576) return `${(bytes / 1024).toFixed(0)} KB`;
        return `${(bytes / 1048576).toFixed(1)} MB`;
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

    return (
        <AdminShell>
            <div className="px-6 py-8 max-w-5xl">
                {/* Title + Add Button */}
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h1 className="text-2xl font-bold">Downloadable Attachments</h1>
                        <p className="text-secondary text-sm mt-1">
                            Form templates shown on the landing page for artists and employees to download.
                        </p>
                    </div>
                    <button
                        onClick={() => { setShowForm(!showForm); setError(''); setSuccess(''); }}
                        className="btn btn-primary btn-sm"
                    >
                        {showForm ? 'Cancel' : '+ Add Attachment'}
                    </button>
                </div>

                {/* Alerts */}
                {error && (
                    <div className="p-3 rounded-lg bg-[var(--danger-soft)] border border-red-500/20 text-danger text-sm mb-6">
                        {error}
                    </div>
                )}
                {success && (
                    <div className="p-3 rounded-lg bg-[var(--success-soft)] border border-emerald-500/20 text-success text-sm mb-6">
                        {success}
                    </div>
                )}

                {/* Upload Form */}
                {showForm && (
                    <div className="card-glass p-6 mb-8 animate-fade-in">
                        <h3 className="text-lg font-semibold mb-4">Upload New Attachment</h3>
                        <form onSubmit={handleUpload} className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="att-title">Title *</label>
                                    <input
                                        id="att-title"
                                        type="text"
                                        placeholder="e.g. W-9 Tax Form"
                                        value={title}
                                        onChange={(e) => setTitle(e.target.value)}
                                        required
                                    />
                                </div>
                                <div>
                                    <label htmlFor="att-order">Display Order</label>
                                    <input
                                        id="att-order"
                                        type="number"
                                        placeholder="0"
                                        value={displayOrder}
                                        onChange={(e) => setDisplayOrder(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div>
                                <label htmlFor="att-desc">Description</label>
                                <input
                                    id="att-desc"
                                    type="text"
                                    placeholder="Short description shown on landing page"
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                />
                            </div>


                            <div>
                                <label htmlFor="att-file">File *</label>
                                <div
                                    className={`upload-zone ${selectedFile ? 'has-file' : ''}`}
                                    onClick={() => fileRef.current?.click()}
                                    style={{ padding: '1.5rem' }}
                                >
                                    {selectedFile ? (
                                        <div className="flex items-center justify-center gap-3">
                                            <svg className="w-6 h-6 text-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                            <span className="font-medium text-success">{selectedFile.name}</span>
                                            <span className="text-sm text-muted">({formatFileSize(selectedFile.size)})</span>
                                        </div>
                                    ) : (
                                        <div className="flex items-center justify-center gap-2 text-secondary">
                                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                                            </svg>
                                            Click to choose a file (PDF, DOCX, images)
                                        </div>
                                    )}
                                    <input
                                        ref={fileRef}
                                        id="att-file"
                                        type="file"
                                        className="hidden"
                                        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
                                        onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => { setShowForm(false); resetForm(); }}
                                    className="btn btn-secondary btn-sm"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={uploading}
                                    className="btn btn-primary btn-sm"
                                >
                                    {uploading ? (
                                        <>
                                            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                                            </svg>
                                            Uploading…
                                        </>
                                    ) : (
                                        'Upload Attachment'
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {/* Attachments List */}
                {attachments.length === 0 ? (
                    <div className="card-glass p-12 text-center">
                        <svg className="w-16 h-16 mx-auto mb-4 text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                        </svg>
                        <h3 className="text-lg font-semibold mb-2">No Attachments Yet</h3>
                        <p className="text-secondary mb-6">
                            Upload form templates (W-9, W-4, I-9, etc.) for applicants to download from the landing page.
                        </p>
                        <button onClick={() => setShowForm(true)} className="btn btn-primary btn-sm">
                            + Upload First Attachment
                        </button>
                    </div>
                ) : (
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Title</th>
                                    <th>File</th>
                                    <th>Size</th>
                                    <th>Order</th>
                                    <th>Status</th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody>
                                {attachments.map((att) => (
                                    <tr key={att.id}>
                                        <td>
                                            <div>
                                                <span className="font-medium">{att.title}</span>
                                                {att.description && (
                                                    <p className="text-xs text-muted mt-0.5">{att.description}</p>
                                                )}
                                            </div>
                                        </td>
                                        <td className="text-sm text-secondary font-mono">{att.file_name}</td>
                                        <td className="text-sm text-muted">{formatFileSize(att.file_size)}</td>
                                        <td className="text-sm text-muted text-center">{att.display_order}</td>
                                        <td>
                                            <span className={`badge ${att.is_active ? 'badge-approved' : 'badge-pending'}`}>
                                                {att.is_active ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>
                                        <td>
                                            <button
                                                onClick={() => handleDelete(att.id, att.title)}
                                                className="btn btn-ghost btn-sm text-danger"
                                                title="Delete attachment"
                                            >
                                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                </svg>
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </AdminShell>
    );
}
