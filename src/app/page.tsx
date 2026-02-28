'use client';

import { useState, useEffect, useRef } from 'react';
import { Lock, Search, Plus, Shield, Copy, Edit2, CheckCircle2 } from 'lucide-react';

interface Account {
    id: string;
    title: string;
    username: string;
    password_plain: string;
    notes_plain: string | null;
    services: string;
    updated_at: number;
}

export default function VaultManager() {
    const [isLocked, setIsLocked] = useState(true);
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [accounts, setAccounts] = useState<Account[]>([]);
    const [search, setSearch] = useState('');
    const [copiedId, setCopiedId] = useState<string | null>(null);

    // Timer references for security requirements
    const lockTimerRef = useRef<NodeJS.Timeout>(null);

    const resetLockTimer = () => {
        if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
        // Auto-lock 5 min
        lockTimerRef.current = setTimeout(() => {
            handleLock();
        }, 5 * 60 * 1000);
    };

    useEffect(() => {
        const checkStatus = async () => {
            try {
                const res = await fetch('/api/status');
                const data = await res.json();
                setIsLocked(data.locked);
            } catch (e) {
                console.error("Lock state check failed", e);
            }
        };
        checkStatus();

        const activityEvents = ['mousedown', 'keydown', 'mousemove', 'touchstart'];
        const handleActivity = () => {
            if (!isLocked) resetLockTimer();
        };

        activityEvents.forEach(e => document.addEventListener(e, handleActivity));
        return () => {
            activityEvents.forEach(e => document.removeEventListener(e, handleActivity));
            if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
        };
    }, [isLocked]);

    const handleUnlock = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (!password) {
            setError("Inserisci una password (se il Vault è vuoto, questa diventerà la tua Master Password).");
            return;
        }

        try {
            const res = await fetch('/api/unlock', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password })
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || 'Failed to unlock');
            }

            setIsLocked(false);
            setPassword('');
            fetchAccounts();
            resetLockTimer();
        } catch (err: any) {
            setError(err.toString());
        }
    };

    const handleLock = async () => {
        try {
            await fetch('/api/lock', { method: 'POST' });
            setIsLocked(true);
            setAccounts([]);
        } catch (err) {
            console.error(err);
        }
    };

    const fetchAccounts = async () => {
        try {
            const res = await fetch('/api/accounts');
            if (!res.ok) throw new Error('Failed to fetch accounts');
            const data = await res.json();
            setAccounts(data);
        } catch (err) {
            console.error(err);
        }
    };

    const copyToClipboard = async (text: string, id: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopiedId(id);

            // Clipboard wipe 20 sec
            setTimeout(() => {
                navigator.clipboard.writeText('');
            }, 20000);

            setTimeout(() => setCopiedId(null), 2000);
        } catch (err) {
            console.error('Failed to copy', err);
        }
    };

    const [isAdding, setIsAdding] = useState(false);
    const [newTitle, setNewTitle] = useState('');
    const [newUsername, setNewUsername] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [newNotes, setNewNotes] = useState('');
    const [newServices, setNewServices] = useState('');

    const resetAddForm = () => {
        setNewTitle('');
        setNewUsername('');
        setNewPassword('');
        setNewNotes('');
        setNewServices('');
        setIsAdding(false);
    };

    const handleAddAccount = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/accounts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: newTitle,
                    username: newUsername,
                    password_plain: newPassword,
                    notes_plain: newNotes || null,
                    services: newServices
                })
            });
            if (res.ok) {
                resetAddForm();
                fetchAccounts();
            } else {
                console.error("Failed to add account");
            }
        } catch (err) {
            console.error(err);
        }
    };

    if (isLocked) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-neutral-950 p-4">
                <div className="w-full max-w-md bg-neutral-900 rounded-2xl p-8 border border-neutral-800 shadow-2xl block">
                    <div className="flex justify-center mb-6">
                        <div className="p-4 bg-primary-600/10 rounded-full border border-primary-600/20">
                            <Shield className="w-12 h-12 text-primary-500" />
                        </div>
                    </div>
                    <h1 className="text-2xl font-bold text-center text-neutral-100 mb-2">Vault Manager</h1>
                    <p className="text-neutral-400 text-center mb-8 text-sm">Offline Secure Storage Platform</p>

                    <form onSubmit={handleUnlock} className="flex flex-col gap-4">
                        <div>
                            <input
                                type="password"
                                placeholder="Master Password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-3 text-neutral-100 placeholder:text-neutral-600 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all"
                                autoFocus
                            />
                        </div>
                        {error && <p className="text-red-400 text-sm text-center">{error}</p>}
                        <button
                            type="submit"
                            className="w-full bg-neutral-100 hover:bg-white text-neutral-950 font-medium py-3 rounded-xl transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
                        >
                            <Lock className="w-4 h-4" />
                            Unlock Vault
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    const filteredAccounts = accounts.filter(a =>
        a.title.toLowerCase().includes(search.toLowerCase()) ||
        a.username.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="min-h-screen bg-neutral-950 text-neutral-100 relative">
            <header className="sticky top-0 z-10 bg-neutral-950/80 backdrop-blur-md border-b border-neutral-900 px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Shield className="w-6 h-6 text-primary-500" />
                    <h1 className="text-lg font-semibold tracking-wide">Vault</h1>
                </div>

                <div className="flex items-center gap-4">
                    <div className="relative">
                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
                        <input
                            type="text"
                            placeholder="Search..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="bg-neutral-900 border border-neutral-800 rounded-full pl-9 pr-4 py-1.5 text-sm w-64 focus:outline-none focus:border-primary-500 transition-all"
                        />
                    </div>
                    <button onClick={() => setIsAdding(true)} className="bg-primary-600 hover:bg-primary-500 p-1.5 rounded-full transition-colors">
                        <Plus className="w-5 h-5 text-white" />
                    </button>
                    <button onClick={handleLock} className="text-neutral-400 hover:text-white transition-colors p-1.5 hover:bg-neutral-800 rounded-full">
                        <Lock className="w-5 h-5" />
                    </button>
                </div>
            </header>

            <main className="max-w-4xl mx-auto p-6">
                {filteredAccounts.length === 0 ? (
                    <div className="text-center mt-20 p-10 border border-neutral-900 rounded-2xl bg-neutral-900/50">
                        <p className="text-neutral-500 mb-4">No accounts found.</p>
                    </div>
                ) : (
                    <div className="grid gap-4">
                        {filteredAccounts.map(account => (
                            <div key={account.id} className="bg-neutral-900 border border-neutral-800 hover:border-neutral-700 p-5 rounded-2xl transition-all group flex items-center justify-between">
                                <div>
                                    <h3 className="font-semibold text-base">{account.title}</h3>
                                    <p className="text-neutral-400 text-sm mt-1">{account.username}</p>
                                </div>
                                <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-2">
                                    <button
                                        onClick={() => copyToClipboard(account.password_plain, account.id)}
                                        className="p-2 hover:bg-neutral-800 rounded-lg text-neutral-400 hover:text-primary-400 transition-colors"
                                        title="Copy Password"
                                    >
                                        {copiedId === account.id ? <CheckCircle2 className="w-5 h-5 text-green-500" /> : <Copy className="w-5 h-5" />}
                                    </button>
                                    <button className="p-2 hover:bg-neutral-800 rounded-lg text-neutral-400 hover:text-white transition-colors">
                                        <Edit2 className="w-5 h-5" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>

            {isAdding && (
                <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 w-full max-w-md shadow-2xl">
                        <h2 className="text-xl font-bold mb-4">Add New Account</h2>
                        <form onSubmit={handleAddAccount} className="flex flex-col gap-3">
                            <input required type="text" placeholder="Title (e.g. Gmail)" value={newTitle} onChange={e => setNewTitle(e.target.value)} className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2" />
                            <input required type="text" placeholder="Username / Email" value={newUsername} onChange={e => setNewUsername(e.target.value)} className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2" />
                            <input required type="password" placeholder="Password" value={newPassword} onChange={e => setNewPassword(e.target.value)} className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2" />
                            <input type="text" placeholder="URL / Service Name (Optional)" value={newServices} onChange={e => setNewServices(e.target.value)} className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2" />
                            <textarea placeholder="Secure Notes (Optional)" value={newNotes} onChange={e => setNewNotes(e.target.value)} className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2 h-20 resize-none"></textarea>
                            <div className="flex gap-3 mt-2">
                                <button type="button" onClick={resetAddForm} className="flex-1 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 transition">Cancel</button>
                                <button type="submit" className="flex-1 py-2 rounded-xl bg-primary-600 hover:bg-primary-500 text-white transition">Save Account</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
