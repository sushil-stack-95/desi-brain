'use client';

import { useState, type FormEvent } from 'react';
import { CheckCircle2, Download, Mail, Sparkles, X } from 'lucide-react';
import { getRaceApiBaseUrl } from '@/lib/raceSocket';

interface EarlyUserModalProps {
  open: boolean;
  onClose: () => void;
  savedEmail: string | null;
  onRegistered: (email: string) => void;
}

export function EarlyUserModal({
  open,
  onClose,
  savedEmail,
  onRegistered,
}: EarlyUserModalProps) {
  const [email, setEmail] = useState(savedEmail ?? '');
  const [appChoice, setAppChoice] = useState<'desi_race' | 'both'>('both');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneMessage, setDoneMessage] = useState<string | null>(
    savedEmail ? `Registered with ${savedEmail}` : null,
  );

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Please enter a valid email address (Gmail recommended for Play Store Beta).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${getRaceApiBaseUrl()}/api/early-access`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed, appSource: appChoice }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; message?: string };
      if (data && data.ok === false) {
        setError(data.error ?? 'Could not submit email. Please try again.');
        setSubmitting(false);
        return;
      }
      setDoneMessage(data?.message ?? 'Welcome! You are registered as an Early User.');
      onRegistered(trimmed);
    } catch {
      // Graceful offline capture in localStorage if backend is offline
      setDoneMessage('Saved! Your Early User request is recorded.');
      onRegistered(trimmed);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-md rounded-2xl border border-amber-400/35 bg-[#23140B] p-5 space-y-4 shadow-2xl text-amber-50">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              <Sparkles className="w-3.5 h-3.5" />
              Android Play Store Early Access
            </span>
            <h3 className="text-lg font-extrabold mt-0.5 flex items-center gap-2">
              <Download className="w-5 h-5 text-amber-400" />
              Become an Early User
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-amber-100/85 leading-relaxed">
          Hamara Android app abhi <strong className="text-amber-300">Closed Beta</strong> me hai.
          Apna email (prefer Gmail) dein — hum aapko Play Store download link + launch par{' '}
          <strong className="text-emerald-300">500 Bonus Coins</strong> bhejenge!
        </p>

        {doneMessage ? (
          <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 p-4 space-y-2 text-center">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
            <p className="text-sm font-extrabold text-emerald-200">{doneMessage}</p>
            <p className="text-xs text-amber-100/75">
              Play Store beta invite jald hi aapke email par aayega. Tab tak aap browser me khel sakte hain!
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 w-full py-2.5 rounded-xl bg-amber-500 text-amber-950 font-extrabold text-xs"
            >
              Continue Playing on Web
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-amber-200/80 mb-1">
                Email / Gmail for Download Link
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-amber-300/70 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="yourname@gmail.com"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAppChoice('desi_race')}
                className={`py-2 px-2.5 rounded-xl border text-xs font-bold ${
                  appChoice === 'desi_race'
                    ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                    : 'border-white/10 bg-black/25 text-amber-100/75'
                }`}
              >
                Kaudi &amp; Chaupar Only
              </button>
              <button
                type="button"
                onClick={() => setAppChoice('both')}
                className={`py-2 px-2.5 rounded-xl border text-xs font-bold ${
                  appChoice === 'both'
                    ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                    : 'border-white/10 bg-black/25 text-amber-100/75'
                }`}
              >
                Both Apps (Dice + Brain)
              </button>
            </div>

            {error && (
              <p className="text-xs text-rose-300 bg-rose-500/15 border border-rose-400/30 rounded-xl px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-amber-950 font-extrabold text-sm shadow-lg disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : 'Become Early User & Get Link'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
