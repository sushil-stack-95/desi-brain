'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { GameKey } from '@desi-brain/game-engine';

const NAMESPACE_MAP: Record<GameKey, string> = {
  kaooa: '/kaooa',
  navakankari: '/navakankari',
  bagh_bakri: '/bagh-bakri',
  pallanguzhi: '/pallanguzhi',
  chess: '/chess',
  chaturanga_4p: '/chaturanga-4p',
};

export interface OnlinePlayerInfo {
  socketId: string;
  userId: string;
  username: string;
  elo: number;
  side: string;
  isBot?: boolean;
}

export interface OnlineRoomSnapshot {
  roomCode: string;
  gameKey: GameKey;
  mode: string;
  players: OnlinePlayerInfo[];
  state: unknown;
}

function getOrCreateGuestUserId(): string {
  if (typeof window === 'undefined') return 'guest-ssr';
  try {
    const existing = localStorage.getItem('desi_brain_uid_v1');
    if (existing) return existing;
    const generated = `guest-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem('desi_brain_uid_v1', generated);
    return generated;
  } catch {
    return `guest-${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function useArenaSocket(
  enabled: boolean,
  activeGame: GameKey,
  onRemoteState: (gameKey: GameKey, state: unknown) => void,
) {
  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [searching, setSearching] = useState(false);
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [mySide, setMySide] = useState<string | null>(null);
  const [players, setPlayers] = useState<OnlinePlayerInfo[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [matchedWithBot, setMatchedWithBot] = useState(false);

  const userIdRef = useRef<string>('guest');
  const tokenRef = useRef<string | null>(null);
  useEffect(() => {
    userIdRef.current = getOrCreateGuestUserId();
    try {
      tokenRef.current = localStorage.getItem('desi_brain_token_v1');
    } catch {
      // ignore
    }
  }, []);

  const syncRoom = useCallback(
    (room: OnlineRoomSnapshot, botMatch = false) => {
      setRoomCode(room.roomCode);
      setPlayers(room.players);
      setMatchedWithBot(botMatch);
      setSearching(false);
      const me = room.players.find(
        (p) => p.socketId === socketRef.current?.id || p.userId === userIdRef.current,
      );
      setMySide(me?.side ?? null);
      onRemoteState(room.gameKey, room.state);
    },
    [onRemoteState],
  );

  useEffect(() => {
    if (!enabled) {
      socketRef.current?.disconnect();
      socketRef.current = null;
      setConnected(false);
      setSearching(false);
      setRoomCode(null);
      setMySide(null);
      setPlayers([]);
      setStatusMessage(null);
      return;
    }

    const baseUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
    // Ensure a signed guest token exists when connecting online
    if (!tokenRef.current) {
      void fetch(`${baseUrl}/api/auth/guest`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: userIdRef.current }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { token?: string; user?: { id: string } } | null) => {
          if (data?.token && data?.user?.id) {
            tokenRef.current = data.token;
            userIdRef.current = data.user.id;
            try {
              localStorage.setItem('desi_brain_token_v1', data.token);
              localStorage.setItem('desi_brain_uid_v1', data.user.id);
            } catch {
              // ignore
            }
          }
        })
        .catch(() => {});
    }

    const ns = NAMESPACE_MAP[activeGame];
    const socket = io(`${baseUrl}${ns}`, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });
    socketRef.current = socket;
    setRoomCode(null);
    setMySide(null);
    setPlayers([]);
    setSearching(false);
    setStatusMessage('Connecting to arena server…');

    socket.on('connect', () => {
      setConnected(true);
      setStatusMessage(null);
    });
    socket.on('disconnect', () => {
      setConnected(false);
      setSearching(false);
    });
    socket.on('connect_error', () => {
      setConnected(false);
      setStatusMessage('API server offline (start port 4000 for live rooms)');
    });
    socket.on('room:updated', (room: OnlineRoomSnapshot) => {
      syncRoom(room, false);
      setStatusMessage(
        room.players.length >= 2
          ? `Connected (${room.players.length} players in room)`
          : 'Waiting for friend to join…',
      );
    });
    socket.on(
      'matchmaking:matched',
      (payload: { room: OnlineRoomSnapshot; matchedWithBot: boolean }) => {
        syncRoom(payload.room, payload.matchedWithBot);
        setStatusMessage(
          payload.matchedWithBot
            ? 'Matched with ChaturBot (7s fallback)'
            : 'Matched with live opponent!',
        );
      },
    );
    socket.on('game:state', (payload: { state: unknown }) => {
      onRemoteState(activeGame, payload.state);
    });
    socket.on('room:player_disconnected', (payload: { remainingPlayers: OnlinePlayerInfo[] }) => {
      setPlayers(payload.remainingPlayers);
      setStatusMessage('Opponent disconnected from room.');
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [enabled, activeGame, onRemoteState, syncRoom]);

  const createPrivateRoom = useCallback(
    (config: Record<string, unknown>, elo: number) => {
      const s = socketRef.current;
      if (!s || !s.connected) {
        setStatusMessage('Not connected to arena server');
        return;
      }
      s.emit(
        'room:create',
        { token: tokenRef.current, userId: userIdRef.current, username: 'Host', elo, config },
        (res: { ok: boolean; room?: OnlineRoomSnapshot; error?: string }) => {
          if (res?.ok && res.room) {
            syncRoom(res.room, false);
            setStatusMessage('Room created! Share code with your friend.');
          } else {
            setStatusMessage(res?.error ?? 'Could not create room');
          }
        },
      );
    },
    [syncRoom],
  );

  const joinPrivateRoom = useCallback(
    (code: string, elo: number) => {
      const s = socketRef.current;
      if (!s || !s.connected) {
        setStatusMessage('Not connected to arena server');
        return;
      }
      s.emit(
        'room:join',
        { token: tokenRef.current, roomCode: code.trim().toUpperCase(), userId: userIdRef.current, username: 'Guest', elo },
        (res: { ok: boolean; room?: OnlineRoomSnapshot; error?: string }) => {
          if (res?.ok && res.room) {
            syncRoom(res.room, false);
            setStatusMessage('Joined room! Match is live.');
          } else {
            setStatusMessage(res?.error ?? 'Room not found or full');
          }
        },
      );
    },
    [syncRoom],
  );

  const findOnlineMatch = useCallback(
    (ranked: boolean, config: Record<string, unknown>, elo: number) => {
      const s = socketRef.current;
      if (!s || !s.connected) {
        setStatusMessage('Not connected to arena server');
        return;
      }
      setSearching(true);
      setStatusMessage('Searching opponent… (7s auto-bot fallback)');
      s.emit(
        'matchmaking:join',
        { token: tokenRef.current, userId: userIdRef.current, username: 'Challenger', elo, ranked, config },
        (res: { ok: boolean }) => {
          if (!res?.ok) {
            setSearching(false);
            setStatusMessage('Could not join matchmaking');
          }
        },
      );
    },
    [],
  );

  const sendMove = useCallback(
    (move: unknown) => {
      const s = socketRef.current;
      if (!s || !roomCode) return;
      s.emit('game:move', { roomCode, move }, (res: { ok: boolean; error?: string }) => {
        if (res && !res.ok && res.error) {
          setStatusMessage(res.error);
        }
      });
    },
    [roomCode],
  );

  const requestRematch = useCallback(() => {
    const s = socketRef.current;
    if (!s || !roomCode) return;
    s.emit('game:rematch_swap', { roomCode }, (res: { ok: boolean; error?: string }) => {
      if (res && !res.ok && res.error) {
        setStatusMessage(res.error);
      }
    });
  }, [roomCode]);

  return {
    connected,
    searching,
    roomCode,
    mySide,
    players,
    statusMessage,
    matchedWithBot,
    createPrivateRoom,
    joinPrivateRoom,
    findOnlineMatch,
    sendMove,
    requestRematch,
  };
}
