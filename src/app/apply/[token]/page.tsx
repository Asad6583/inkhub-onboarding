'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams } from 'next/navigation';
import {
    ApplicationType,
    ApplicationTypeLabels,
    DocumentType,
    DocumentTypeLabels,
    STEPS_BY_TYPE,
    type OnboardingApplication,
    type OnboardingStep,
    type OnboardingDocument,
} from '@/types/onboarding';

type UploadedMap = Record<string, OnboardingDocument>;

export default function ApplyPage() {
    const { token } = useParams<{ token: string }>();
    const [app, setApp] = useState<OnboardingApplication | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [currentStep, setCurrentStep] = useState(0);
    const [uploaded, setUploaded] = useState<UploadedMap>({});
    const [uploading, setUploading] = useState(false);
    const [completed, setCompleted] = useState(false);

    // Fetch application data
    useEffect(() => {
        if (!token) return;
        (async () => {
            try {
                const res = await fetch(`/api/apply/${token}`);
                if (!res.ok) throw new Error('Application not found');
                const data: OnboardingApplication = await res.json();
                setApp(data);
                setCurrentStep(data.progress_step);
                setCompleted(data.status === 'completed' || data.status === 'approved');

                // Build uploaded map from existing documents
                const map: UploadedMap = {};
                data.documents?.forEach((doc) => {
                    map[doc.document_type] = doc;
                });
                setUploaded(map);
            } catch {
                setError('Unable to load application. Please check your link and try again.');
            } finally {
                setLoading(false);
            }
        })();
    }, [token]);

    const steps: OnboardingStep[] = app ? STEPS_BY_TYPE[app.application_type as ApplicationType] : [];

    const saveProgress = useCallback(async (stepIndex: number, isComplete: boolean) => {
        await fetch(`/api/apply/${token}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                step: stepIndex,
                action: isComplete ? 'complete' : 'save',
            }),
        });
    }, [token]);

    const handleFileUpload = async (docType: DocumentType, file: File) => {
        setUploading(true);
        try {
            const formData = new FormData();
            formData.append('token', token);
            formData.append('docType', docType);
            formData.append('file', file);

            const res = await fetch('/api/upload', {
                method: 'POST',
                body: formData,
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || 'Upload failed');
            }

            const doc: OnboardingDocument = await res.json();
            setUploaded((prev) => ({ ...prev, [docType]: doc }));

            // Move to next step or complete
            const nextStep = currentStep + 1;
            const isLast = nextStep >= steps.length;

            if (isLast) {
                await saveProgress(nextStep, true);
                setCompleted(true);
            } else {
                setCurrentStep(nextStep);
                await saveProgress(nextStep, false);
            }
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Upload failed');
        } finally {
            setUploading(false);
        }
    };

    // Loading screen
    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center animate-fade-in">
                    <div className="w-12 h-12 rounded-full border-4 border-[var(--accent)] border-t-transparent animate-spin mx-auto mb-4" />
                    <p className="text-secondary">Loading your application…</p>
                </div>
            </div>
        );
    }

    // Error screen
    if (error && !app) {
        return (
            <div className="min-h-screen flex items-center justify-center px-4">
                <div className="card-glass p-10 max-w-md text-center animate-fade-in">
                    <div className="text-4xl mb-4">😕</div>
                    <h2 className="text-xl font-semibold mb-2">Application Not Found</h2>
                    <p className="text-secondary mb-6">{error}</p>
                    <a href="/" className="btn btn-primary">Start New Application</a>
                </div>
            </div>
        );
    }

    // Completion screen
    if (completed) {
        return (
            <div className="min-h-screen flex items-center justify-center px-4">
                <div className="card-glass p-10 max-w-lg text-center animate-fade-in">
                    <div className="w-20 h-20 rounded-full bg-[var(--success-soft)] flex items-center justify-center mx-auto mb-6">
                        <svg className="w-10 h-10 text-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                    </div>
                    <h2 className="text-3xl font-bold mb-3">You&apos;re All Set! 🎉</h2>
                    <p className="text-secondary text-lg mb-2">
                        Thank you, <strong className="text-[var(--text-primary)]">{app?.name}</strong>!
                    </p>
                    <p className="text-secondary mb-8">
                        Your <strong>{ApplicationTypeLabels[app?.application_type as ApplicationType]}</strong> application has been submitted
                        successfully. Melissa will review your documents and get back to you shortly.
                    </p>
                    <div className="card p-4 text-sm text-left space-y-2">
                        <div className="flex justify-between">
                            <span className="text-muted">Application ID</span>
                            <span className="font-mono">#{app?.id}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-muted">Documents</span>
                            <span className="text-success">{Object.keys(uploaded).length} / {steps.length} uploaded</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-muted">Status</span>
                            <span className="badge badge-completed">Completed</span>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    const currentStepData = steps[currentStep];

    return (
        <div className="min-h-screen flex flex-col">
            {/* Header */}
            <header className="border-b border-b-[var(--border-subtle)] px-6 py-4">
                <div className="max-w-6xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[var(--accent)] to-purple-500 flex items-center justify-center text-white font-bold text-sm">
                            IH
                        </div>
                        <div>
                            <span className="text-lg font-semibold tracking-tight">InkHub</span>
                            <span className="text-muted text-sm ml-2 hidden sm:inline">
                                {ApplicationTypeLabels[app!.application_type as ApplicationType]} Application
                            </span>
                        </div>
                    </div>
                    <div className="text-sm text-muted">
                        Welcome, <span className="text-[var(--text-primary)] font-medium">{app?.name}</span>
                    </div>
                </div>
            </header>

            <div className="flex-1 flex max-w-6xl mx-auto w-full">
                {/* Sidebar — Progress Steps */}
                <aside className="hidden md:block w-72 border-r border-r-[var(--border-subtle)] p-6 space-y-1">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted mb-4">
                        Steps ({currentStep}/{steps.length})
                    </h3>
                    {steps.map((step, i) => {
                        const isCompleted = uploaded[step.docType] !== undefined;
                        const isActive = i === currentStep;
                        return (
                            <button
                                key={step.id}
                                onClick={() => { if (isCompleted || i <= currentStep) setCurrentStep(i); }}
                                className={`step-item w-full text-left ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''}`}
                            >
                                <div className="step-circle">
                                    {isCompleted ? (
                                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                        </svg>
                                    ) : (
                                        i + 1
                                    )}
                                </div>
                                <div>
                                    <div className={`text-sm font-medium ${isActive ? 'text-[var(--text-primary)]' : 'text-secondary'}`}>
                                        {step.label}
                                    </div>
                                    {isCompleted && (
                                        <div className="text-xs text-success mt-0.5">Uploaded ✓</div>
                                    )}
                                </div>
                            </button>
                        );
                    })}
                </aside>

                {/* Main Content — Current Step */}
                <main className="flex-1 p-6 md:p-10">
                    {/* Mobile progress bar */}
                    <div className="md:hidden mb-6">
                        <div className="flex items-center justify-between text-sm text-muted mb-2">
                            <span>Step {currentStep + 1} of {steps.length}</span>
                            <span>{Math.round((Object.keys(uploaded).length / steps.length) * 100)}%</span>
                        </div>
                        <div className="h-2 bg-[var(--bg-elevated)] rounded-full overflow-hidden">
                            <div
                                className="h-full bg-gradient-to-r from-[var(--accent)] to-purple-400 rounded-full transition-all duration-500"
                                style={{ width: `${(Object.keys(uploaded).length / steps.length) * 100}%` }}
                            />
                        </div>
                    </div>

                    {currentStepData && (
                        <div className="animate-slide-in" key={currentStepData.id}>
                            <h2 className="text-2xl font-bold mb-2">{currentStepData.label}</h2>
                            <p className="text-secondary mb-8">{currentStepData.description}</p>

                            {error && (
                                <div className="p-3 rounded-lg bg-[var(--danger-soft)] border border-red-500/20 text-danger text-sm mb-6">
                                    {error}
                                </div>
                            )}

                            {currentStepData.docType === DocumentType.Signature ? (
                                <SignaturePad
                                    onSave={(blob) => {
                                        const file = new File([blob], 'signature.png', { type: 'image/png' });
                                        handleFileUpload(DocumentType.Signature, file);
                                    }}
                                    uploading={uploading}
                                    existingDoc={uploaded[DocumentType.Signature]}
                                />
                            ) : (
                                <FileUploadZone
                                    docType={currentStepData.docType}
                                    onUpload={(file) => handleFileUpload(currentStepData.docType, file)}
                                    uploading={uploading}
                                    existingDoc={uploaded[currentStepData.docType]}
                                />
                            )}

                            {/* Navigation */}
                            <div className="flex items-center justify-between mt-8 pt-6 border-t border-t-[var(--border-subtle)]">
                                <button
                                    onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
                                    disabled={currentStep === 0}
                                    className="btn btn-secondary btn-sm"
                                >
                                    ← Previous
                                </button>
                                {uploaded[currentStepData.docType] && currentStep < steps.length - 1 && (
                                    <button
                                        onClick={() => setCurrentStep(currentStep + 1)}
                                        className="btn btn-primary btn-sm"
                                    >
                                        Next →
                                    </button>
                                )}
                            </div>
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
}

/* ═══════════════════════════════════════════════════════════════
   File Upload Zone Component
   ═══════════════════════════════════════════════════════════════ */

function FileUploadZone({
    docType,
    onUpload,
    uploading,
    existingDoc,
}: {
    docType: DocumentType;
    onUpload: (file: File) => void;
    uploading: boolean;
    existingDoc?: OnboardingDocument;
}) {
    const [dragOver, setDragOver] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const handleFile = (file: File) => {
        const maxSize = 50 * 1024 * 1024; // 50 MB
        if (file.size > maxSize) {
            alert('File too large. Maximum size is 50 MB.');
            return;
        }
        onUpload(file);
    };

    if (existingDoc) {
        return (
            <div className="upload-zone has-file">
                <svg className="w-10 h-10 mx-auto mb-3 text-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="font-medium text-success mb-1">
                    {DocumentTypeLabels[docType]} uploaded
                </p>
                <p className="text-sm text-muted">
                    {existingDoc.original_name} ({((existingDoc.file_size ?? 0) / 1024).toFixed(1)} KB)
                </p>
                <button
                    onClick={() => inputRef.current?.click()}
                    className="btn btn-ghost btn-sm mt-3"
                    disabled={uploading}
                >
                    Replace File
                </button>
                <input
                    ref={inputRef}
                    type="file"
                    className="hidden"
                    accept=".pdf,.jpg,.jpeg,.png,.webp,.gif"
                    onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
                />
            </div>
        );
    }

    return (
        <div
            className={`upload-zone ${dragOver ? 'drag-over' : ''}`}
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                const file = e.dataTransfer.files[0];
                if (file) handleFile(file);
            }}
        >
            {uploading ? (
                <>
                    <div className="w-10 h-10 rounded-full border-4 border-[var(--accent)] border-t-transparent animate-spin mx-auto mb-3" />
                    <p className="text-secondary">Uploading…</p>
                </>
            ) : (
                <>
                    <svg className="w-12 h-12 mx-auto mb-4 text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                    </svg>
                    <p className="font-medium mb-1">
                        Drag & drop your file here, or <span className="text-accent underline">browse</span>
                    </p>
                    <p className="text-sm text-muted">
                        PDF, JPEG, PNG, WebP — up to 50 MB
                    </p>
                </>
            )}
            <input
                ref={inputRef}
                type="file"
                className="hidden"
                accept=".pdf,.jpg,.jpeg,.png,.webp,.gif"
                onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
            />
        </div>
    );
}

/* ═══════════════════════════════════════════════════════════════
   Signature Pad Component
   ═══════════════════════════════════════════════════════════════ */

function SignaturePad({
    onSave,
    uploading,
    existingDoc,
}: {
    onSave: (blob: Blob) => void;
    uploading: boolean;
    existingDoc?: OnboardingDocument;
}) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [hasDrawn, setHasDrawn] = useState(false);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // High-DPI support
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        ctx.scale(dpr, dpr);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, rect.width, rect.height);
        ctx.strokeStyle = '#1a1a2e';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
    }, []);

    const getPos = (e: React.MouseEvent | React.TouchEvent) => {
        const canvas = canvasRef.current!;
        const rect = canvas.getBoundingClientRect();
        if ('touches' in e) {
            return {
                x: e.touches[0].clientX - rect.left,
                y: e.touches[0].clientY - rect.top,
            };
        }
        return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    const startDraw = (e: React.MouseEvent | React.TouchEvent) => {
        const ctx = canvasRef.current?.getContext('2d');
        if (!ctx) return;
        setIsDrawing(true);
        setHasDrawn(true);
        const pos = getPos(e);
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y);
    };

    const draw = (e: React.MouseEvent | React.TouchEvent) => {
        if (!isDrawing) return;
        const ctx = canvasRef.current?.getContext('2d');
        if (!ctx) return;
        const pos = getPos(e);
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();
    };

    const stopDraw = () => setIsDrawing(false);

    const clearCanvas = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const rect = canvas.getBoundingClientRect();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, rect.width, rect.height);
        setHasDrawn(false);
    };

    const handleSave = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        canvas.toBlob(
            (blob) => { if (blob) onSave(blob); },
            'image/png',
        );
    };

    if (existingDoc) {
        return (
            <div className="upload-zone has-file">
                <svg className="w-10 h-10 mx-auto mb-3 text-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="font-medium text-success">Signature saved ✓</p>
                <p className="text-sm text-muted mt-1">Your electronic signature has been recorded.</p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="border border-[var(--border-default)] rounded-2xl overflow-hidden bg-white">
                <canvas
                    ref={canvasRef}
                    className="signature-pad w-full border-0"
                    style={{ height: 200 }}
                    onMouseDown={startDraw}
                    onMouseMove={draw}
                    onMouseUp={stopDraw}
                    onMouseLeave={stopDraw}
                    onTouchStart={startDraw}
                    onTouchMove={draw}
                    onTouchEnd={stopDraw}
                />
            </div>
            <div className="flex items-center gap-3">
                <button onClick={clearCanvas} className="btn btn-secondary btn-sm" type="button">
                    Clear
                </button>
                <button
                    onClick={handleSave}
                    disabled={!hasDrawn || uploading}
                    className="btn btn-primary btn-sm flex-1"
                    type="button"
                >
                    {uploading ? 'Saving…' : 'Save Signature & Submit'}
                </button>
            </div>
            <p className="text-xs text-muted">
                By signing above, you confirm that all information provided is accurate and complete.
            </p>
        </div>
    );
}
