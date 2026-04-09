'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ApplicationType, ApplicationTypeLabels, type OnboardingAttachment } from '@/types/onboarding';

export default function LandingPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    application_type: '' as string,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [attachments, setAttachments] = useState<OnboardingAttachment[]>([]);
  const [attachmentsLoading, setAttachmentsLoading] = useState(true);

  // Scroll reveal
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' },
    );

    document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [attachments]);

  // Fetch attachments
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/attachments');
        if (res.ok) {
          const data = await res.json();
          setAttachments(data);
        }
      } catch {
        // silently ignore — attachments section just won't show
      } finally {
        setAttachmentsLoading(false);
      }
    })();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!form.name || !form.email || !form.phone || !form.application_type) {
      setError('Please fill in all fields.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Something went wrong');

      router.push(`/apply/${data.resume_token}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create application');
    } finally {
      setLoading(false);
    }
  };

  const scrollToApply = () => {
    document.getElementById('apply')?.scrollIntoView({ behavior: 'smooth' });
  };

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / 1048576).toFixed(1)} MB`;
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* ─── Header ─────────────────────────────────────────────── */}
      <header className="border-b border-b-[var(--border-subtle)] px-6 py-4 sticky top-0 z-50 bg-[var(--bg-primary)]/80 backdrop-blur-lg">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[var(--accent)] to-purple-500 flex items-center justify-center text-white font-bold text-sm">
              IH
            </div>
            <span className="text-lg font-semibold tracking-tight">InkHub</span>
            <span className="text-muted text-sm hidden sm:block">Artist & Employee Onboarding</span>
          </div>
          <button onClick={scrollToApply} className="btn btn-primary btn-sm">
            Apply Now
          </button>
        </div>
      </header>

      {/* ─── Hero Section ───────────────────────────────────────── */}
      <section className="landing-section relative overflow-hidden" style={{ padding: '6rem 1.5rem 7rem' }}>
        <div className="hero-bg" />
        <div className="relative z-10 max-w-3xl mx-auto text-center animate-fade-in">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[var(--accent-soft)] border border-[var(--accent)]/20 text-accent text-sm font-medium mb-6">
            <span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-pulse-glow" />
            Now Accepting Applications
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight mb-6 leading-tight">
            Join the{' '}
            <span className="bg-gradient-to-r from-[var(--accent)] to-purple-400 bg-clip-text text-transparent">
              InkHub
            </span>{' '}
            Family
          </h1>
          <p className="text-secondary text-lg sm:text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
            Whether you&apos;re a guest artist, trial artist, or new team member — complete your
            onboarding in minutes with our secure, step-by-step process.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button onClick={scrollToApply} className="btn btn-primary btn-lg">
              Start Your Application →
            </button>
            <a href="#how-it-works" className="btn btn-secondary btn-lg">
              Learn How It Works
            </a>
          </div>
        </div>
      </section>

      <hr className="section-divider" />

      {/* ─── How It Works ───────────────────────────────────────── */}
      <section id="how-it-works" className="landing-section">
        <div className="section-header reveal">
          <div className="section-badge">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
            How It Works
          </div>
          <h2>Simple 3-Step Process</h2>
          <p>From application to approval — we&apos;ve made onboarding effortless.</p>
        </div>

        <div className="features-grid">
          <div className="feature-card reveal reveal-delay-1">
            <div className="step-number">01</div>
            <h3>Submit Your Info</h3>
            <p>Fill out a quick form with your name, email, and the role you&apos;re applying for. You&apos;ll get a secure link instantly.</p>
          </div>
          <div className="feature-card reveal reveal-delay-2">
            <div className="step-number">02</div>
            <h3>Upload Documents</h3>
            <p>Upload your tax forms, licenses, certificates, and sign electronically. Everything is saved automatically.</p>
          </div>
          <div className="feature-card reveal reveal-delay-3">
            <div className="step-number">03</div>
            <h3>Get Approved</h3>
            <p>Our team reviews your documents and gets back to you quickly. You&apos;ll be notified once you&apos;re all set.</p>
          </div>
        </div>
      </section>

      <hr className="section-divider" />

      {/* ─── Downloadable Attachments ───────────────────────────── */}
      <section id="downloads" className="landing-section">
        <div className="section-header reveal">
          <div className="section-badge">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Downloads
          </div>
          <h2>Required Forms & Documents</h2>
          <p>Download the forms you&apos;ll need to complete during onboarding. Fill them out ahead of time to speed up the process.</p>
        </div>

        <div className="downloads-grid">
          {attachmentsLoading ? (
            <>
              {[1, 2, 3].map((i) => (
                <div key={i} className="download-card" style={{ opacity: 0.4 }}>
                  <div className="download-icon">
                    <div className="w-5 h-5 rounded bg-[var(--border-default)] animate-pulse" />
                  </div>
                  <div className="download-info">
                    <div className="h-4 w-32 rounded bg-[var(--border-default)] animate-pulse mb-2" />
                    <div className="h-3 w-20 rounded bg-[var(--border-default)] animate-pulse" />
                  </div>
                </div>
              ))}
            </>
          ) : attachments.length > 0 ? (
            attachments.map((att, i) => (
              <a
                key={att.id}
                href={att.download_url}
                target="_blank"
                rel="noopener noreferrer"
                download={att.file_name}
                className={`download-card reveal reveal-delay-${(i % 3) + 1}`}
              >
                <div className="download-icon">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                </div>
                <div className="download-info">
                  <h4>{att.title}</h4>
                  <p>
                    {att.description && <>{att.description} · </>}
                    {att.file_name}
                    {att.file_size ? ` · ${formatFileSize(att.file_size)}` : ''}
                  </p>
                </div>
              </a>
            ))
          ) : (
            <div className="reveal" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '2rem' }}>
              <div className="card-glass p-8 max-w-md mx-auto">
                <svg className="w-12 h-12 mx-auto mb-4 text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="text-secondary">
                  No downloadable forms are available at the moment. You&apos;ll be guided through the required documents during the application process.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      <hr className="section-divider" />

      {/* ─── Application Form ───────────────────────────────────── */}
      <section id="apply" className="landing-section">
        <div className="max-w-xl mx-auto">
          <div className="section-header reveal">
            <div className="section-badge">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
              Apply Now
            </div>
            <h2>Start Your Application</h2>
            <p>Fill out the form below to begin your onboarding journey. You&apos;ll receive a secure link to complete the process.</p>
          </div>

          {/* Form Card */}
          <div className="card-glass p-8 reveal">
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="name">Full Name</label>
                <input
                  id="name"
                  type="text"
                  placeholder="Jane Doe"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>

              <div>
                <label htmlFor="email">Email Address</label>
                <input
                  id="email"
                  type="email"
                  placeholder="jane@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>

              <div>
                <label htmlFor="phone">Phone Number</label>
                <input
                  id="phone"
                  type="tel"
                  placeholder="(555) 123-4567"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  required
                />
              </div>

              <div>
                <label htmlFor="app-type">Application Type</label>
                <select
                  id="app-type"
                  value={form.application_type}
                  onChange={(e) => setForm({ ...form, application_type: e.target.value })}
                  required
                >
                  <option value="" disabled>
                    Select your role…
                  </option>
                  {Object.entries(ApplicationTypeLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              {error && (
                <div className="p-3 rounded-lg bg-[var(--danger-soft)] border border-red-500/20 text-danger text-sm">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary btn-lg w-full"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                    </svg>
                    Creating Application…
                  </>
                ) : (
                  'Start Application →'
                )}
              </button>
            </form>

            <p className="text-center text-muted text-xs mt-5">
              Your progress is saved automatically. You&apos;ll receive a secure link to resume anytime.
            </p>
          </div>
        </div>
      </section>

      {/* ─── Footer ─────────────────────────────────────────────── */}
      <footer className="border-t border-t-[var(--border-subtle)] px-6 py-8">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-md bg-gradient-to-br from-[var(--accent)] to-purple-500 flex items-center justify-center text-white font-bold text-xs">
              IH
            </div>
            <span className="text-sm font-medium">InkHub Tattoo Shop</span>
          </div>
          <nav className="flex items-center gap-6 text-sm text-muted">
            <a href="#how-it-works" className="hover:text-[var(--text-primary)] transition-colors">How It Works</a>
            <a href="#downloads" className="hover:text-[var(--text-primary)] transition-colors">Downloads</a>
            <button onClick={scrollToApply} className="hover:text-[var(--text-primary)] transition-colors cursor-pointer bg-transparent border-none text-inherit font-inherit">
              Apply
            </button>
          </nav>
          <p className="text-muted text-xs">
            © {new Date().getFullYear()} InkHub Tattoo Shop. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
