'use client';

import { useState } from 'react';
import { Check, Copy, Crown, MessageSquare, MessageSquareOff, Share2 } from 'lucide-react';
import { buildWhatsAppInviteUrl, shareRoomInvite } from '@/lib/raceMobile';

export interface LobbyMember {
  playerId: string;
  name: string;
  isBot: boolean;
  connected: boolean;
}

interface PrivateLobbyCardProps {
  code: string;
  gameTitle: string;
  hostPlayerId: string;
  localPlayerId: string;
  maxPlayers: number;
  chatEnabled: boolean;
  members: LobbyMember[];
  onToggleChat: (enabled: boolean) => void;
  onStartMatch: () => void;
}

export function PrivateLobbyCard({
  code,
  gameTitle,
  hostPlayerId,
  localPlayerId,
  maxPlayers,
  chatEnabled,
  members,
  onToggleChat,
  onStartMatch,
}: PrivateLobbyCardProps) {
  const [copied, setCopied] = useState(false);
  const isHost = hostPlayerId === localPlayerId;

  const handleShare = async () => {
    const res = await shareRoomInvite(code, gameTitle);
    if (res === 'copied') {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleCopyCode = async () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="rounded-2xl border border-amber-400/35 bg-black/40 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="text-[11px] uppercase tracking-wider text-amber-300/80 font-semibold">
            Private Room Code
          </span>
          <p className="text-2xl font-black tracking-widest font-mono text-amber-200">{code}</p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopyCode}
            className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold flex items-center gap-1.5"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="px-3 py-2 rounded-xl bg-amber-500 text-amber-950 font-bold text-xs flex items-center gap-1.5"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Invite</span>
          </button>

          <a
            href={buildWhatsAppInviteUrl(code, gameTitle)}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
          >
            WhatsApp
          </a>
        </div>
      </div>

      {/* Joined Players */}
      <div className="space-y-1.5">
        <p className="text-xs text-amber-100/75 font-semibold">
          Players ({members.length}/{maxPlayers})
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {members.map((m) => (
            <div
              key={m.playerId}
              className="px-2.5 py-1.5 rounded-lg bg-white/8 border border-white/10 flex items-center justify-between text-xs"
            >
              <span className="truncate font-medium flex items-center gap-1">
                {m.playerId === hostPlayerId && <Crown className="w-3 h-3 text-amber-400 shrink-0" />}
                {m.name}
              </span>
              <span
                className={`w-2 h-2 rounded-full ${m.connected ? 'bg-emerald-400' : 'bg-zinc-500'}`}
                title={m.connected ? 'Connected' : 'Reconnecting'}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Host Controls */}
      {isHost ? (
        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <button
            type="button"
            onClick={() => onToggleChat(!chatEnabled)}
            className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            {chatEnabled ? (
              <>
                <MessageSquare className="w-3.5 h-3.5 text-emerald-300" />
                <span>Quick Chat: ON</span>
              </>
            ) : (
              <>
                <MessageSquareOff className="w-3.5 h-3.5 text-rose-300" />
                <span>Quick Chat: OFF</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onStartMatch}
            className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-extrabold text-xs sm:text-sm"
          >
            Start Match (Fill Empty Seats with Bots)
          </button>
        </div>
      ) : (
        <p className="text-xs text-amber-200/80 text-center py-1">
          Waiting for room host to start the match...
        </p>
      )}
    </div>
  );
}
