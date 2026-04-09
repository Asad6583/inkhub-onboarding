'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminLoginPage() {
    const router = useRouter();
    const [secret, setSecret] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            // Verify by making a test request to the admin API
            const res = await fetch('/api/admin/applications', {
                headers: { 'x-admin-secret': secret },
            });

            if (!res.ok) throw new Error('Invalid admin password');

            // Store in sessionStorage
            sessionStorage.setItem('admin_secret', secret);
            router.push('/admin/dashboard');
        } catch {
            setError('Access denied. Please check your password.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center px-4">
            <div className="w-full max-w-sm animate-fade-in">
                <div className="text-center mb-8">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--accent)] to-purple-500 flex items-center justify-center text-white font-bold text-xl mx-auto mb-4">
                        IH
                    </div>
                    <h1 className="text-2xl font-bold">Admin Access</h1>
                    <p className="text-secondary text-sm mt-1">Enter your admin password to continue</p>
                </div>

                <div className="card-glass p-6">
                    <form onSubmit={handleLogin} className="space-y-4">
                        <div>
                            <label htmlFor="admin-secret">Admin Password</label>
                            <input
                                id="admin-secret"
                                type="password"
                                placeholder="Enter admin secret…"
                                value={secret}
                                onChange={(e) => setSecret(e.target.value)}
                                required
                                autoFocus
                            />
                        </div>

                        {error && (
                            <div className="p-3 rounded-lg bg-[var(--danger-soft)] border border-red-500/20 text-danger text-sm">
                                {error}
                            </div>
                        )}

                        <button type="submit" disabled={loading} className="btn btn-primary w-full">
                            {loading ? 'Verifying…' : 'Sign In'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
