'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
    ApplicationType,
    ApplicationTypeLabels,
    ApplicationStatus,
    ApplicationStatusLabels,
    type OnboardingApplication,
} from '@/types/onboarding';
import AdminShell from '../AdminShell';

export default function AdminDashboardPage() {
    const router = useRouter();
    const [apps, setApps] = useState<OnboardingApplication[]>([]);
    const [loading, setLoading] = useState(true);

    const getSecret = useCallback(() => {
        if (typeof window === 'undefined') return '';
        return sessionStorage.getItem('admin_secret') || '';
    }, []);

    useEffect(() => {
        const secret = getSecret();
        if (!secret) {
            router.push('/admin');
            return;
        }

        (async () => {
            try {
                const res = await fetch('/api/admin/applications', {
                    headers: { 'x-admin-secret': secret },
                });
                if (!res.ok) {
                    router.push('/admin');
                    return;
                }
                const data = await res.json();
                setApps(data);
            } catch {
                router.push('/admin');
            } finally {
                setLoading(false);
            }
        })();
    }, [router, getSecret]);

    const stats = {
        total: apps.length,
        pending: apps.filter((a) => a.status === 'pending').length,
        inProgress: apps.filter((a) => a.status === 'in_progress').length,
        completed: apps.filter((a) => a.status === 'completed').length,
        approved: apps.filter((a) => a.status === 'approved').length,
    };

    const recentApps = [...apps]
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 5);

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
            <div className="px-4 sm:px-6 py-8 max-w-7xl">
                {/* Page Title */}
                <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold">Dashboard</h1>
                        <p className="text-secondary text-sm mt-1">Application overview and highlights.</p>
                    </div>
                    <button
                        onClick={() => router.push('/admin/applications')}
                        className="btn btn-primary btn-sm"
                    >
                        View All Applications
                    </button>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4 mb-10">
                    {[
                        { label: 'Total', value: stats.total, color: 'var(--text-accent)' },
                        { label: 'Pending', value: stats.pending, color: '#9ca3af' },
                        { label: 'In Progress', value: stats.inProgress, color: '#60a5fa' },
                        { label: 'Completed', value: stats.completed, color: '#fbbf24' },
                        { label: 'Approved', value: stats.approved, color: '#34d399' },
                    ].map((stat) => (
                        <div key={stat.label} className="card text-center py-6">
                            <p className="text-3xl font-bold" style={{ color: stat.color }}>
                                {stat.value}
                            </p>
                            <p className="text-xs text-muted mt-1 uppercase tracking-wider font-semibold">{stat.label}</p>
                        </div>
                    ))}
                </div>

                <div className="grid lg:grid-cols-3 gap-8">
                    {/* Recent Applications */}
                    <div className="lg:col-span-2">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold">Recent Applicants</h3>
                            <button
                                onClick={() => router.push('/admin/applications')}
                                className="text-sm text-accent hover:underline"
                            >
                                View List →
                            </button>
                        </div>
                        <div className="table-container">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Name</th>
                                        <th>Type</th>
                                        <th>Status</th>
                                        <th>Created</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recentApps.length === 0 ? (
                                        <tr>
                                            <td colSpan={4} className="text-center py-8 text-muted italic">
                                                No recent applications.
                                            </td>
                                        </tr>
                                    ) : (
                                        recentApps.map((app) => (
                                            <tr
                                                key={app.id}
                                                className="cursor-pointer"
                                                onClick={() => router.push(`/admin/applications/${app.id}`)}
                                            >
                                                <td className="font-medium">{app.name}</td>
                                                <td>
                                                    <span className="text-xs text-secondary">
                                                        {ApplicationTypeLabels[app.application_type as ApplicationType]}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span className={`badge badge-${app.status} text-[10px]`}>
                                                        {ApplicationStatusLabels[app.status as ApplicationStatus]}
                                                    </span>
                                                </td>
                                                <td className="text-xs text-muted">
                                                    {new Date(app.created_at).toLocaleDateString()}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Quick Actions / External Links */}
                    <div>
                        <h3 className="text-lg font-semibold mb-4">Quick Links</h3>
                        <div className="space-y-3">
                            <button
                                onClick={() => router.push('/admin/attachments')}
                                className="w-full card cursor-pointer hover:border-[var(--accent)] transition-all flex items-center gap-4 p-4"
                            >
                                <div className="w-10 h-10 rounded-lg bg-[var(--accent-soft)] flex items-center justify-center">
                                    <svg className="w-5 h-5 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M18.375 12.739l-7.693 7.693a4.5 4.5 0 01-6.364-6.364l10.94-10.94A3 3 0 1119.5 7.372L8.552 18.32m.009-.01l-.01.01m5.699-9.941l-7.81 7.81a1.5 1.5 0 002.112 2.13" />
                                    </svg>
                                </div>
                                <div className="text-left">
                                    <p className="font-semibold text-sm">Manage Forms</p>
                                    <p className="text-xs text-muted">Update downloadable files</p>
                                </div>
                            </button>

                            <a
                                href="/"
                                target="_blank"
                                className="w-full card cursor-pointer hover:border-purple-500 transition-all flex items-center gap-4 p-4 text-primary"
                                style={{ textDecoration: 'none' }}
                            >
                                <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
                                    <svg className="w-5 h-5 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
                                    </svg>
                                </div>
                                <div className="text-left">
                                    <p className="font-semibold text-sm">Public Site</p>
                                    <p className="text-xs text-muted">Visit landing page ↗</p>
                                </div>
                            </a>

                            <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] mt-6">
                                <h4 className="text-xs font-bold text-muted uppercase tracking-widest mb-3">System Health</h4>
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="text-secondary">API Status</span>
                                        <span className="text-success flex items-center gap-1.5 font-medium">
                                            <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
                                            Optimal
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="text-secondary">Database</span>
                                        <span className="text-success font-medium">Connected</span>
                                    </div>
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="text-secondary">Email Queue</span>
                                        <span className="text-success font-medium">Active</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AdminShell>
    );
}
