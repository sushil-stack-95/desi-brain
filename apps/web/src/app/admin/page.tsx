'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  Copy,
  KeyRound,
  Mail,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { getRaceApiBaseUrl } from '@/lib/raceSocket';

interface EarlySignup {
  email: string;
  appSource: string;
  createdAt: string;
}

interface UserQueryItem {
  id: string;
  name: string;
  email: string;
  category: 'bug' | 'feature' | 'feedback' | 'other';
  message: string;
  appSource?: string;
  status: 'open' | 'resolved';
  createdAt: string;
}

const ADMIN_KEY_STORAGE = 'desi_race_admin_key_v1';

export default function AdminPage() {
  const [adminKey, setAdminKey] = useState('desi-admin-123');
  const [authed, setAuthed] = useState(false);
  const [activeSection, setActiveSection] = useState<'queries' | 'early'>('queries');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'resolved'>('all');
  const [queries, setQueries] = useState<UserQueryItem[]>([]);
  const [earlySignups, setEarlySignups] = useState<EarlySignup[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copiedCsv, setCopiedCsv] = useState(false);

  const loadLocalFallbacks = useCallback(() => {
    if (typeof window === 'undefined') return { localQueries: [] as UserQueryItem[], localEarly: [] as EarlySignup[] };
    try {
      const localQueries = JSON.parse(
        window.localStorage.getItem('desi_race_local_queries_v1') ?? '[]',
      ) as UserQueryItem[];
      const savedEarly = window.localStorage.getItem('desi_race_early_email_v1');
      const localEarly: EarlySignup[] = savedEarly
        ? [{ email: savedEarly, appSource: 'local', createdAt: new Date().toISOString() }]
        : [];
      return { localQueries, localEarly };
    } catch {
      return { localQueries: [], localEarly: [] };
    }
  }, []);

  const fetchOverview = useCallback(
    async (keyToUse: string) => {
      setLoading(true);
      setError(null);
      const { localQueries, localEarly } = loadLocalFallbacks();
      try {
        const res = await fetch(`${getRaceApiBaseUrl()}/api/admin/overview`, {
          headers: { 'x-admin-key': keyToUse },
        });
        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          queries?: UserQueryItem[];
          earlyAccessList?: EarlySignup[];
        };
        if (!data.ok) {
          setError(data.error ?? 'Invalid admin key');
          setAuthed(false);
          return;
        }
        setAuthed(true);
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(ADMIN_KEY_STORAGE, keyToUse);
        }
        setQueries([...(data.queries ?? []), ...localQueries]);
        setEarlySignups([...(data.earlyAccessList ?? []), ...localEarly]);
      } catch {
        // Offline / API stopped fallback for local inspection
        if (keyToUse === 'desi-admin-123') {
          setAuthed(true);
          setQueries(localQueries);
          setEarlySignups(localEarly);
          setError('Backend offline — showing locally cached items only.');
        } else {
          setError('Unable to reach backend API.');
        }
      } finally {
        setLoading(false);
      }
    },
    [loadLocalFallbacks],
  );

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(ADMIN_KEY_STORAGE);
      if (saved) {
        setAdminKey(saved);
        void fetchOverview(saved);
      }
    }
  }, [fetchOverview]);

  const handleLogin = (e: FormEvent) => {
    e.preventDefault();
    void fetchOverview(adminKey);
  };

  const toggleQueryStatus = async (q: UserQueryItem) => {
    const nextStatus = q.status === 'open' ? 'resolved' : 'open';
    setQueries((prev) =>
      prev.map((item) => (item.id === q.id ? { ...item, status: nextStatus } : item)),
    );
    try {
      await fetch(`${getRaceApiBaseUrl()}/api/admin/queries/${q.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-key': adminKey,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
    } catch {
      // Local optimistic update remains
    }
  };

  const copyEmailsCsv = async () => {
    const emails = Array.from(new Set(earlySignups.map((e) => e.email))).join(', ');
    if (emails && typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(emails);
      setCopiedCsv(true);
      setTimeout(() => setCopiedCsv(false), 1800);
    }
  };

  const visibleQueries =
    statusFilter === 'all' ? queries : queries.filter((q) => q.status === statusFilter);

  return (
    <div className="min-h-screen bg-[#1B100A] text-amber-50 px-4 py-6">
      <div className="max-w-5xl mx-auto space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Hub</span>
            </Link>
            <div>
              <h1 className="text-lg font-extrabold flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-amber-400" />
                Admin — User Queries &amp; Early Access
              </h1>
              <p className="text-xs text-amber-200/70">
                Manage player queries, bug reports, and Play Store Beta signups
              </p>
            </div>
          </div>

          {authed && (
            <button
              type="button"
              onClick={() => void fetchOverview(adminKey)}
              className="px-3 py-1.5 rounded-xl bg-amber-500 text-amber-950 font-bold text-xs flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          )}
        </header>

        {!authed ? (
          <form
            onSubmit={handleLogin}
            className="max-w-sm mx-auto rounded-2xl border border-amber-400/30 bg-black/35 p-5 space-y-3"
          >
            <div className="flex items-center gap-2 text-amber-300 font-bold text-sm">
              <KeyRound className="w-4 h-4" />
              <span>Admin Access Key</span>
            </div>
            <input
              type="password"
              value={adminKey}
              onChange={(e) => setAdminKey(e.target.value)}
              placeholder="Enter ADMIN_KEY"
              className="w-full px-3 py-2 rounded-xl bg-black/45 border border-white/15 text-sm outline-none focus:border-amber-400"
            />
            <p className="text-[11px] text-amber-200/65">
              Default local dev key: <code>desi-admin-123</code>
            </p>
            {error && <p className="text-xs text-rose-300">{error}</p>}
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-amber-500 text-amber-950 font-extrabold text-sm"
            >
              Open Admin Inbox
            </button>
          </form>
        ) : (
          <>
            {error && (
              <p className="text-xs text-amber-200 bg-amber-500/15 border border-amber-400/30 rounded-xl px-3 py-2">
                {error}
              </p>
            )}

            {/* Summary KPIs */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-white/10 bg-black/30 p-3.5">
                <p className="text-[11px] text-amber-200/70 font-semibold">Total User Queries</p>
                <p className="text-2xl font-black text-amber-300 mt-0.5">{queries.length}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/30 p-3.5">
                <p className="text-[11px] text-amber-200/70 font-semibold">Open Queries</p>
                <p className="text-2xl font-black text-rose-300 mt-0.5">
                  {queries.filter((q) => q.status === 'open').length}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/30 p-3.5">
                <p className="text-[11px] text-amber-200/70 font-semibold">Early User Emails</p>
                <p className="text-2xl font-black text-emerald-300 mt-0.5">{earlySignups.length}</p>
              </div>
            </div>

            {/* Section Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setActiveSection('queries')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                    activeSection === 'queries'
                      ? 'bg-amber-500 text-amber-950'
                      : 'bg-white/10 text-amber-100/80'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>All User Queries ({queries.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection('early')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                    activeSection === 'early'
                      ? 'bg-emerald-500 text-emerald-950'
                      : 'bg-white/10 text-amber-100/80'
                  }`}
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Early Access Emails ({earlySignups.length})</span>
                </button>
              </div>

              {activeSection === 'queries' ? (
                <div className="flex gap-1.5">
                  {(['all', 'open', 'resolved'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${
                        statusFilter === st ? 'bg-amber-500 text-amber-950' : 'bg-white/10'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => void copyEmailsCsv()}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold flex items-center gap-1.5"
                >
                  {copiedCsv ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCsv ? 'Copied Emails!' : 'Copy All Emails'}</span>
                </button>
              )}
            </div>

            {/* Section Body */}
            {activeSection === 'queries' ? (
              <div className="space-y-2.5">
                {visibleQueries.length === 0 ? (
                  <div className="rounded-2xl border border-white/10 bg-black/25 p-8 text-center text-xs text-amber-200/70">
                    No user queries yet.
                  </div>
                ) : (
                  visibleQueries.map((q) => (
                    <div
                      key={q.id}
                      className="rounded-2xl border border-white/10 bg-black/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-extrabold text-amber-200">{q.name}</span>
                          <span className="text-amber-100/60">({q.email})</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-500/20 text-amber-300">
                            {q.category}
                          </span>
                          {q.appSource && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/20 text-sky-300">
                              {q.appSource}
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              q.status === 'resolved'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-rose-500/20 text-rose-300'
                            }`}
                          >
                            {q.status}
                          </span>
                        </div>
                        <p className="text-sm text-amber-50">{q.message}</p>
                        <p className="text-[10px] text-amber-200/55">
                          {new Date(q.createdAt).toLocaleString()}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => void toggleQueryStatus(q)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 ${
                          q.status === 'open'
                            ? 'bg-emerald-500 text-emerald-950'
                            : 'bg-white/10 text-amber-100'
                        }`}
                      >
                        {q.status === 'open' ? 'Mark Resolved' : 'Reopen'}
                      </button>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-white/10 bg-black/30 overflow-x-auto">
                {earlySignups.length === 0 ? (
                  <p className="p-8 text-center text-xs text-amber-200/70">
                    No early user email signups yet.
                  </p>
                ) : (
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-white/10 text-amber-200/75 text-xs">
                        <th className="py-2.5 px-4">Email</th>
                        <th className="py-2.5 px-4">App Interest</th>
                        <th className="py-2.5 px-4">Signed Up</th>
                      </tr>
                    </thead>
                    <tbody>
                      {earlySignups.map((item, i) => (
                        <tr key={`${item.email}_${i}`} className="border-b border-white/5">
                          <td className="py-2.5 px-4 font-semibold text-emerald-200">{item.email}</td>
                          <td className="py-2.5 px-4">{item.appSource}</td>
                          <td className="py-2.5 px-4 text-xs text-amber-200/70">
                            {new Date(item.createdAt).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
