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

export default function AdminApplicationsListPage() {
    const router = useRouter();
    const [apps, setApps] = useState<OnboardingApplication[]>([]);
    const [loading, setLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState<string>('all');
    const [filterType, setFilterType] = useState<string>('all');
    const [search, setSearch] = useState('');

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

    const filtered = apps.filter((app) => {
        if (filterStatus !== 'all' && app.status !== filterStatus) return false;
        if (filterType !== 'all' && app.application_type !== filterType) return false;
        if (search) {
            const q = search.toLowerCase();
            return (
                app.name.toLowerCase().includes(q) ||
                app.email.toLowerCase().includes(q) ||
                app.phone.includes(q)
            );
        }
        return true;
    });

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
                <div className="mb-8">
                    <h1 className="text-2xl font-bold">Applications</h1>
                    <p className="text-secondary text-sm mt-1">Manage and review all onboarding applications.</p>
                </div>

                {/* Filters */}
                <div className="filter-bar">
                    <div className="filter-input-wrapper">
                        <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <input
                            type="text"
                            placeholder="Search name, email, phone…"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>

                    <div className="filter-group">
                        <label>Status</label>
                        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                            <option value="all">All Statuses</option>
                            {Object.entries(ApplicationStatusLabels).map(([val, label]) => (
                                <option key={val} value={val}>{label}</option>
                            ))}
                        </select>
                    </div>

                    <div className="filter-group">
                        <label>Role</label>
                        <select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
                            <option value="all">All Types</option>
                            {Object.entries(ApplicationTypeLabels).map(([val, label]) => (
                                <option key={val} value={val}>{label}</option>
                            ))}
                        </select>
                    </div>

                    <div className="ml-auto">
                        <div className="count-badge">
                            {filtered.length} application{filtered.length !== 1 ? 's' : ''}
                        </div>
                    </div>
                </div>

                {/* Table */}
                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Type</th>
                                <th>Status</th>
                                <th>Progress</th>
                                <th>Created</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="text-center py-12 text-muted">
                                        No applications found.
                                    </td>
                                </tr>
                            ) : (
                                filtered.map((app) => (
                                    <tr
                                        key={app.id}
                                        className="cursor-pointer"
                                        onClick={() => router.push(`/admin/applications/${app.id}`)}
                                    >
                                        <td className="font-mono text-muted">#{app.id}</td>
                                        <td className="font-medium">{app.name}</td>
                                        <td className="text-secondary">{app.email}</td>
                                        <td>
                                            <span className="text-sm">
                                                {ApplicationTypeLabels[app.application_type as ApplicationType]}
                                            </span>
                                        </td>
                                        <td>
                                            <span className={`badge badge-${app.status}`}>
                                                {ApplicationStatusLabels[app.status as ApplicationStatus]}
                                            </span>
                                        </td>
                                        <td>
                                            <span className="text-sm text-muted">
                                                Step {app.progress_step}
                                            </span>
                                        </td>
                                        <td className="text-sm text-muted">
                                            {new Date(app.created_at).toLocaleDateString()}
                                        </td>
                                        <td>
                                            <span className="text-accent text-sm">View →</span>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </AdminShell>
    );
}
