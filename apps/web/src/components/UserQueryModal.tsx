'use client';

import { useState, type FormEvent } from 'react';
import { CheckCircle2, MessageSquarePlus, X } from 'lucide-react';
import { getRaceApiBaseUrl } from '@/lib/raceSocket';

interface UserQueryModalProps {
  open: boolean;
  onClose: () => void;
  defaultName?: string;
  appSource?: 'desi_race' | 'desi_brain';
}

const LOCAL_QUERIES_KEY = 'desi_race_local_queries_v1';

export function UserQueryModal({ open, onClose, defaultName = '', appSource = 'desi_race' }: UserQueryModalProps) {
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState<'bug' | 'feature' | 'feedback' | 'other'>('feedback');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  if (!open) return null;

  const saveLocalBackup = (entry: {
    id: string;
    name: string;
    email: string;
    category: 'bug' | 'feature' | 'feedback' | 'other';
    message: string;
    status: 'open' | 'resolved';
    createdAt: string;
  }) => {
    if (typeof window === 'undefined') return;
    try {
      const existing = JSON.parse(
        window.localStorage.getItem(LOCAL_QUERIES_KEY) ?? '[]',
      ) as typeof entry[];
      window.localStorage.setItem(LOCAL_QUERIES_KEY, JSON.stringify([entry, ...existing]));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmedMsg = message.trim();
    if (trimmedMsg.length < 4) {
      setError('Please write at least 4 characters describing your question or feedback.');
      return;
    }

    setSubmitting(true);
    const fallbackRecord = {
      id: `local_${Date.now()}`,
      name: name.trim() || 'Player',
      email: email.trim().toLowerCase() || 'anonymous',
      category,
      message: trimmedMsg,
      status: 'open' as const,
      createdAt: new Date().toISOString(),
    };

    try {
      const res = await fetch(`${getRaceApiBaseUrl()}/api/queries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: fallbackRecord.name,
          email: email.trim(),
          category,
          message: trimmedMsg,
          appSource,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (data && data.ok === false) {
        setError(data.error ?? 'Could not submit query.');
        setSubmitting(false);
        return;
      }
      setSubmitted(true);
    } catch {
      saveLocalBackup(fallbackRecord);
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setSubmitted(false);
    setMessage('');
    setError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-md rounded-2xl border border-amber-400/35 bg-[#23140B] p-5 space-y-4 shadow-2xl text-amber-50">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold flex items-center gap-2">
              <MessageSquarePlus className="w-5 h-5 text-amber-400" />
              Send Query / Feedback
            </h3>
            <p className="text-xs text-amber-200/75 mt-0.5">
              Report a bug, request a game rule, or ask a question.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {submitted ? (
          <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 p-4 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
            <p className="text-sm font-extrabold text-emerald-200">Query Received!</p>
            <p className="text-xs text-amber-100/80">
              Shukriya! Aapka message admin team tak pahunch gaya hai.
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="w-full py-2 rounded-xl bg-amber-500 text-amber-950 font-extrabold text-xs"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-amber-200/80 mb-1">
                  Your Name
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={60}
                  placeholder="Player"
                  className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-amber-200/80 mb-1">
                  Email (Optional)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-amber-200/80 mb-1">
                Category
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {(['feedback', 'bug', 'feature', 'other'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`py-1.5 rounded-lg text-[11px] font-bold capitalize border ${
                      category === cat
                        ? 'border-amber-400 bg-amber-500 text-amber-950'
                        : 'border-white/10 bg-black/30 text-amber-100/80'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-amber-200/80 mb-1">
                Your Query / Message
              </label>
              <textarea
                rows={3}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your query, bug, or game suggestion..."
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs outline-none focus:border-amber-400 resize-none"
              />
            </div>

            {error && (
              <p className="text-xs text-rose-300 bg-rose-500/15 border border-rose-400/30 rounded-xl px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-amber-950 font-extrabold text-xs shadow"
            >
              {submitting ? 'Sending...' : 'Submit Query'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
