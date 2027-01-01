'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  applyTurnMove,
  chooseBotMove,
  createMatchState,
  GAME_LABELS,
  PLAYER_PALETTE,
  QUICK_REACTIONS,
  rollForCurrentTurn,
  type ActiveGameConfig,
  type BoardThemeKey,
  type BotDifficulty,
  type GameKey,
  type LanguageCode,
  type PlayMode,
  type PlayerSetup,
  type PlayerState,
  type TokenSkinKey,
  type UnifiedGameState,
} from '@desi-brain/race-engine';
import {
  ArrowLeft,
  Award,
  Bot,
  Coins,
  Crown,
  Download,
  Gamepad2,
  Gift,
  Globe,
  Lock,
  Maximize2,
  MessageSquarePlus,
  Minimize2,
  Palette,
  Play,
  RefreshCw,
  RotateCcw,
  Settings2,
  Smartphone,
  Sparkles,
  Trophy,
  Users,
  Video,
  Volume2,
  VolumeX,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import type { Socket } from 'socket.io-client';
import { ApkDownloadButton } from '@/components/ApkDownloadButton';
import { ArenaSettingsModal } from '@/components/ArenaSettingsModal';
import { AshtaBoardSvg } from '@/components/boards/AshtaBoardSvg';
import { LudoBoardSvg } from '@/components/boards/LudoBoardSvg';
import { MokshaBoardSvg } from '@/components/boards/MokshaBoardSvg';
import { CornerPlayerPod } from '@/components/CornerPlayerPod';
import { EarlyUserModal } from '@/components/EarlyUserModal';
import { PrivateLobbyCard, type LobbyMember } from '@/components/PrivateLobbyCard';
import { RulesPreviewModal } from '@/components/RulesPreviewModal';
import { UserQueryModal } from '@/components/UserQueryModal';
import { adMobManager } from '@/lib/admob';
import { desiAudio } from '@/lib/raceAudio';
import { initMobileStatusBar, isNativeMobile, registerBackButtonHandler } from '@/lib/raceMobile';
import {
  canClaimDailyBonus,
  DEFAULT_RACE_PROGRESSION,
  getTodayKey,
  loadRaceProgression,
  saveRaceProgression,
  SKIN_COSTS,
  THEME_COSTS,
  type RacePlayerProgression,
} from '@/lib/raceProgression';
import { connectRaceSocket, getRaceApiBaseUrl, setRaceApiBaseUrl } from '@/lib/raceSocket';
import { RACE_BOARD_THEMES, TOKEN_SKINS } from '@/lib/raceThemes';

type ActiveTab = 'hub' | 'arena' | 'leaderboard' | 'customize';

interface LeaderboardRow {
  rank: number;
  username: string;
  gameKey: 'all' | 'ludo' | 'ashta' | 'moksha';
  badge: string;
  elo: number;
  wins: number;
  winStreak: number;
}

interface ActiveLobbyState {
  code: string;
  hostPlayerId: string;
  chatEnabled: boolean;
  maxPlayers: number;
  members: LobbyMember[];
}

const FALLBACK_LEADERBOARD: LeaderboardRow[] = [
  { rank: 1, username: 'ChauparUstad_99', gameKey: 'ludo', badge: 'Chaupar Ustad', elo: 1640, wins: 84, winStreak: 7 },
  { rank: 2, username: 'KaudiKing_IN', gameKey: 'ashta', badge: 'Ashta Master', elo: 1610, wins: 63, winStreak: 6 },
  { rank: 3, username: 'GalliChampion', gameKey: 'ludo', badge: 'Galli Champion', elo: 1585, wins: 71, winStreak: 5 },
  { rank: 4, username: 'MeeraDice', gameKey: 'moksha', badge: 'Moksha Seeker', elo: 1540, wins: 58, winStreak: 4 },
];

export function DesiArenaApp() {
  // UX & Heritage Preferences
  const [tab, setTab] = useState<ActiveTab>('hub');
  const [lang, setLang] = useState<LanguageCode>('hinglish');
  const [themeKey, setThemeKey] = useState<BoardThemeKey>('warm_wood');
  const [tokenSkin, setTokenSkin] = useState<TokenSkinKey>('lakdi_goti');
  const [sfxOn, setSfxOn] = useState(true);
  const [hapticsOn, setHapticsOn] = useState(true);
  const [autoMoveSingle, setAutoMoveSingle] = useState(true);
  const [is3dView, setIs3dView] = useState(true);
  const [fullStage, setFullStage] = useState(false);
  const [setupModalOpen, setSetupModalOpen] = useState(false);
  const [arenaSettingsOpen, setArenaSettingsOpen] = useState(false);
  const [earlyModalOpen, setEarlyModalOpen] = useState(false);
  const [queryModalOpen, setQueryModalOpen] = useState(false);
  const [earlyEmail, setEarlyEmail] = useState<string | null>(null);
  const [isNativeApp, setIsNativeApp] = useState(false);

  // Progression & Monetization
  const [progression, setProgression] = useState<RacePlayerProgression>(DEFAULT_RACE_PROGRESSION);
  const [adBusy, setAdBusy] = useState(false);
  const [doubleClaimedForMatch, setDoubleClaimedForMatch] = useState(false);
  const [previewGame, setPreviewGame] = useState<'pachisi' | 'vimaanam' | null>(null);

  // Match Configurator
  const [selectedGame, setSelectedGame] = useState<'ludo' | 'ashta' | 'moksha'>('ludo');
  const [playMode, setPlayMode] = useState<PlayMode>('vs_bot');
  const [playerCount, setPlayerCount] = useState<number>(4);
  const [humanCount, setHumanCount] = useState<number>(2);
  const [botDifficulty, setBotDifficulty] = useState<BotDifficulty>('medium');
  const [turnTimerSec, setTurnTimerSec] = useState<0 | 10 | 20>(20);
  const [localNames, setLocalNames] = useState<string[]>([
    'Aarav',
    'Diya',
    'Kabir',
    'Meera',
    'Rohan',
    'Ananya',
  ]);

  // Per-game customizable options
  const [ludoGotis, setLudoGotis] = useState<1 | 2 | 3 | 4>(4);
  const [ludoMode, setLudoMode] = useState<'classic' | 'express'>('classic');
  const [ludoSafeZones, setLudoSafeZones] = useState<boolean>(true);

  const [ashtaBoardSize, setAshtaBoardSize] = useState<5 | 7>(5);
  const [ashtaGotis, setAshtaGotis] = useState<2 | 3 | 4>(4);
  const [ashtaCaptureRequired, setAshtaCaptureRequired] = useState<boolean>(true);

  const [mokshaBoardMode, setMokshaBoardMode] = useState<'classic_100' | 'fast_50'>('classic_100');
  const [mokshaGotis, setMokshaGotis] = useState<1 | 2>(1);
  const [mokshaBonusLadder, setMokshaBonusLadder] = useState<boolean>(true);

  // Online / Private Room State
  const [serverUrlInput, setServerUrlInput] = useState('http://localhost:4005');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [lobby, setLobby] = useState<ActiveLobbyState | null>(null);
  const [onlineStatus, setOnlineStatus] = useState<string | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const localPlayerIdRef = useRef(`usr_${Math.random().toString(36).slice(2, 8)}`);

  // Active Game State & Hop Animation
  const [gameState, setGameState] = useState<UnifiedGameState | null>(null);
  const [displayState, setDisplayState] = useState<UnifiedGameState | null>(null);
  const [isAnimatingMove, setIsAnimatingMove] = useState(false);
  const [isRollingDice, setIsRollingDice] = useState(false);
  const [displayDiceValue, setDisplayDiceValue] = useState<number>(6);
  const [timerRemaining, setTimerRemaining] = useState<number | null>(null);
  const [floatingReaction, setFloatingReaction] = useState<string | null>(null);
  const [eventBanner, setEventBanner] = useState<string | null>(null);
  const matchRewardRecordedRef = useRef<string | null>(null);

  // Leaderboard filters
  const [lbGame, setLbGame] = useState<'all' | 'ludo' | 'ashta' | 'moksha'>('all');
  const [lbPeriod, setLbPeriod] = useState<'weekly' | 'all_time'>('weekly');
  const [leaderboard, setLeaderboard] = useState<LeaderboardRow[]>(FALLBACK_LEADERBOARD);

  const theme = RACE_BOARD_THEMES[themeKey];
  const playerName = localNames[0] || 'Player 1';

  useEffect(() => {
    void initMobileStatusBar();
    void adMobManager.initialize();
    void adMobManager.showBanner();
    setProgression(loadRaceProgression());
    setServerUrlInput(getRaceApiBaseUrl());
    setIsNativeApp(isNativeMobile());

    if (typeof window !== 'undefined') {
      const savedEarly = window.localStorage.getItem('desi_race_early_email_v1');
      if (savedEarly) setEarlyEmail(savedEarly);
      const params = new URLSearchParams(window.location.search);
      const codeParam = params.get('room');
      const gameParam = params.get('game');
      if (gameParam === 'ludo' || gameParam === 'ashta' || gameParam === 'moksha') {
        setSelectedGame(gameParam);
        setSetupModalOpen(true);
      }
      if (codeParam) {
        setPlayMode('private_room');
        setRoomCodeInput(codeParam.toUpperCase().slice(0, 6));
        setSetupModalOpen(true);
      }
    }
  }, []);

  // Android Hardware Back Button support via Capacitor App plugin
  useEffect(() => {
    let cleanup = () => {};
    void registerBackButtonHandler(() => {
      if (queryModalOpen) {
        setQueryModalOpen(false);
        return true;
      }
      if (earlyModalOpen) {
        setEarlyModalOpen(false);
        return true;
      }
      if (arenaSettingsOpen) {
        setArenaSettingsOpen(false);
        return true;
      }
      if (setupModalOpen) {
        setSetupModalOpen(false);
        return true;
      }
      if (previewGame) {
        setPreviewGame(null);
        return true;
      }
      if (tab !== 'hub') {
        setTab('hub');
        return true;
      }
      return false;
    }).then((fn) => {
      cleanup = fn;
    });
    return () => cleanup();
  }, [tab, previewGame, setupModalOpen, arenaSettingsOpen, earlyModalOpen, queryModalOpen]);

  useEffect(() => {
    desiAudio.sfxEnabled = sfxOn;
    desiAudio.hapticsEnabled = hapticsOn;
  }, [sfxOn, hapticsOn]);

  useEffect(() => {
    if (selectedGame === 'ashta' && playerCount > 4) {
      setPlayerCount(4);
    }
  }, [selectedGame, playerCount]);

  useEffect(() => {
    if (humanCount > playerCount) {
      setHumanCount(playerCount);
    }
  }, [playerCount, humanCount]);

  const updateProgression = useCallback((updater: (prev: RacePlayerProgression) => RacePlayerProgression) => {
    setProgression((prev) => {
      const next = updater(prev);
      saveRaceProgression(next);
      return next;
    });
  }, []);

  // Fetch filtered leaderboard
  useEffect(() => {
    if (tab !== 'leaderboard') return;
    fetch(`${getRaceApiBaseUrl()}/api/leaderboard?game=${lbGame}&period=${lbPeriod}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.entries?.length) {
          setLeaderboard(data.entries);
        }
      })
      .catch(() => {
        const local =
          lbGame === 'all'
            ? FALLBACK_LEADERBOARD
            : FALLBACK_LEADERBOARD.filter((r) => r.gameKey === lbGame);
        setLeaderboard(local);
      });
  }, [tab, lbGame, lbPeriod]);

  const buildActiveConfig = useCallback(
    (overrideGame?: 'ludo' | 'ashta' | 'moksha'): ActiveGameConfig => {
      const game = overrideGame ?? selectedGame;
      if (game === 'ludo') {
        return {
          gameKey: 'ludo',
          playerCount,
          gotiCount: ludoGotis,
          mode: ludoMode,
          safeZonesEnabled: ludoSafeZones,
          turnTimerSec,
        };
      }
      if (game === 'ashta') {
        return {
          gameKey: 'ashta',
          playerCount: Math.min(4, playerCount),
          gotiCount: ashtaGotis,
          boardSize: ashtaBoardSize,
          captureCompulsory: ashtaCaptureRequired,
          turnTimerSec,
        };
      }
      return {
        gameKey: 'moksha',
        playerCount,
        gotiCount: mokshaGotis,
        boardMode: mokshaBoardMode,
        bonusLadder: mokshaBonusLadder,
        turnTimerSec,
      };
    },
    [
      selectedGame,
      playerCount,
      ludoGotis,
      ludoMode,
      ludoSafeZones,
      turnTimerSec,
      ashtaGotis,
      ashtaBoardSize,
      ashtaCaptureRequired,
      mokshaGotis,
      mokshaBoardMode,
      mokshaBonusLadder,
    ],
  );

  const playSoundAndBanner = useCallback(
    (prev: UnifiedGameState | null, next: UnifiedGameState) => {
      if (!prev) return;
      if (next.phase === 'finished' && prev.phase !== 'finished') {
        desiAudio.playVictoryChime();
        setEventBanner('Match Complete!');
        return;
      }
      if (next.turnCount > prev.turnCount) {
        const latestLog = next.logs[next.logs.length - 1]?.message ?? '';
        if (latestLog.includes('captured')) {
          desiAudio.playDholakGhungroo();
          setEventBanner('Goti Captured!');
        } else if (latestLog.includes('climbed a ladder')) {
          desiAudio.playDholakGhungroo();
          setEventBanner('Seedhi! Ladder Climb!');
        } else if (latestLog.includes('slid down a snake')) {
          desiAudio.playWoodThak();
          setEventBanner('Saanp Slide!');
        } else if (latestLog.includes('home') || latestLog.includes('Moksha')) {
          desiAudio.playVictoryChime();
          setEventBanner('Goti Home!');
        } else {
          desiAudio.playWoodThak();
        }
      } else if (next.lastRoll && next.lastRoll !== prev.lastRoll) {
        desiAudio.playKaudiRattle();
      }
    },
    [],
  );

  // Step-by-step hop animation for token progress transitions
  const commitMoveWithHop = useCallback(
    async (prev: UnifiedGameState, tokenId: string) => {
      const move = prev.legalMoves.find((m) => m.tokenId === tokenId);
      const next = applyTurnMove(prev, tokenId);

      if (!move || move.fromProgress < 0 || move.specialEvent === 'snake' || move.specialEvent === 'ladder') {
        setGameState(next);
        setDisplayState(next);
        playSoundAndBanner(prev, next);
        return;
      }

      const steps = move.toProgress - move.fromProgress;
      if (steps <= 1 || steps > 8) {
        setGameState(next);
        setDisplayState(next);
        playSoundAndBanner(prev, next);
        return;
      }

      setIsAnimatingMove(true);
      for (let s = 1; s < steps; s++) {
        const intermediate = structuredClone(prev);
        const curPlayer = intermediate.players[intermediate.currentTurnIndex];
        const tok = curPlayer.tokens.find((t) => t.id === tokenId);
        if (tok) {
          tok.progress = move.fromProgress + s;
        }
        intermediate.legalMoves = [];
        setDisplayState(intermediate);
        desiAudio.playWoodThak();
        await new Promise((r) => setTimeout(r, 85));
      }

      setIsAnimatingMove(false);
      setGameState(next);
      setDisplayState(next);
      playSoundAndBanner(prev, next);
    },
    [playSoundAndBanner],
  );

  const launchOfflineConfig = useCallback(
    (cfg: ActiveGameConfig, modeOverride?: PlayMode) => {
      socketRef.current?.disconnect();
      socketRef.current = null;
      setLobby(null);
      setDoubleClaimedForMatch(false);
      matchRewardRecordedRef.current = null;

      const effectiveMode = modeOverride ?? playMode;
      const count = cfg.playerCount;
      const humans = effectiveMode === 'vs_bot' ? 1 : Math.min(humanCount, count);
      const botNames = ['Chacha Bot', 'Rani Bot', 'Karan Bot', 'Naina Bot', 'Vikram Bot'];

      const setups: PlayerSetup[] = Array.from({ length: count }, (_, idx) => {
        const isHuman = idx < humans;
        return {
          id: isHuman ? `local_${idx}` : `bot_${idx}`,
          name: isHuman ? localNames[idx]?.trim() || `Player ${idx + 1}` : botNames[idx % botNames.length],
          isBot: !isHuman,
          botDifficulty,
        };
      });

      const initial = createMatchState(`local_${Date.now()}`, setups, cfg);
      setGameState(initial);
      setDisplayState(initial);
      setSetupModalOpen(false);
      setTab('arena');
      desiAudio.playWoodThak();
    },
    [playMode, humanCount, localNames, botDifficulty],
  );

  const handleRestartCurrentMatch = useCallback(() => {
    const active = displayState ?? gameState;
    if (!active) return;

    if (lobby?.code && lobby.hostPlayerId === localPlayerIdRef.current && socketRef.current) {
      socketRef.current.emit('room:start', {
        code: lobby.code,
        playerId: localPlayerIdRef.current,
      });
      setEventBanner('Match Restarted!');
      return;
    }

    const hasBots = active.players.some((p) => p.isBot);
    launchOfflineConfig(active.config, hasBots ? 'vs_bot' : 'pass_and_play');
    setEventBanner('Match Restarted!');
  }, [displayState, gameState, lobby, launchOfflineConfig]);

  const startQuickPreset = (preset: 'ludo_4p' | 'ashta_5x5' | 'moksha_50') => {
    if (preset === 'ludo_4p') {
      setSelectedGame('ludo');
      setPlayerCount(4);
      setLudoGotis(2);
      setLudoMode('express');
      launchOfflineConfig(
        {
          gameKey: 'ludo',
          playerCount: 4,
          gotiCount: 2,
          mode: 'express',
          safeZonesEnabled: true,
          turnTimerSec: 20,
        },
        'vs_bot',
      );
    } else if (preset === 'ashta_5x5') {
      setSelectedGame('ashta');
      setPlayerCount(4);
      setAshtaBoardSize(5);
      launchOfflineConfig(
        {
          gameKey: 'ashta',
          playerCount: 4,
          gotiCount: 4,
          boardSize: 5,
          captureCompulsory: true,
          turnTimerSec: 20,
        },
        'vs_bot',
      );
    } else {
      setSelectedGame('moksha');
      setPlayerCount(4);
      setMokshaBoardMode('fast_50');
      launchOfflineConfig(
        {
          gameKey: 'moksha',
          playerCount: 4,
          gotiCount: 1,
          boardMode: 'fast_50',
          bonusLadder: true,
          turnTimerSec: 20,
        },
        'vs_bot',
      );
    }
  };

  const connectAndJoinOnline = useCallback(
    (action: 'create' | 'join' | 'quick_match') => {
      socketRef.current?.disconnect();
      const socket = connectRaceSocket(selectedGame);
      socketRef.current = socket;
      const cfg = buildActiveConfig();
      const myId = localPlayerIdRef.current;

      setOnlineStatus('Connecting to Desi Race server...');

      socket.on('connect_error', () => {
        setOnlineStatus('Backend offline — start NestJS API or use Offline Pass-and-Play / Bot.');
      });

      socket.on('room:updated', (room) => {
        setLobby({
          code: room.code,
          hostPlayerId: room.hostPlayerId,
          chatEnabled: room.chatEnabled ?? true,
          maxPlayers: room.config.playerCount,
          members: room.members,
        });
        setOnlineStatus(`Room ${room.code}: ${room.members.length}/${room.config.playerCount} players`);
      });

      socket.on('matchmaking:matched', (room) => {
        setLobby({
          code: room.code,
          hostPlayerId: room.hostPlayerId,
          chatEnabled: room.chatEnabled ?? true,
          maxPlayers: room.config.playerCount,
          members: room.members,
        });
        setOnlineStatus(`Matched in room ${room.code}!`);
        if (room.state) {
          setGameState(room.state);
          setDisplayState(room.state);
          setSetupModalOpen(false);
          setTab('arena');
        }
      });

      socket.on('match:state', (nextState: UnifiedGameState) => {
        setGameState((prev) => {
          playSoundAndBanner(prev, nextState);
          return nextState;
        });
        setDisplayState(nextState);
        setSetupModalOpen(false);
        setTab('arena');
      });

      socket.on('room:reaction', (payload: { name: string; text: string }) => {
        setFloatingReaction(`${payload.name}: "${payload.text}"`);
      });

      socket.on('connect', () => {
        if (action === 'create') {
          socket.emit('room:create', {
            playerId: myId,
            name: playerName || 'Host',
            config: cfg,
            chatEnabled: true,
          });
        } else if (action === 'join') {
          socket.emit(
            'room:join',
            {
              code: roomCodeInput.trim().toUpperCase(),
              playerId: myId,
              name: playerName || 'Guest',
            },
            (ack: { ok?: boolean; error?: string }) => {
              if (ack && !ack.ok && ack.error) {
                setOnlineStatus(ack.error);
              }
            },
          );
        } else {
          setOnlineStatus('Searching players (7s Auto-Bot fallback)...');
          socket.emit('matchmaking:join', {
            playerId: myId,
            name: playerName || 'Player',
            preset: `${cfg.playerCount}P_${cfg.gameKey}`,
            config: cfg,
          });
        }
      });
    },
    [selectedGame, buildActiveConfig, playerName, roomCodeInput, playSoundAndBanner],
  );

  const triggerDiceTumble = useCallback((finalValue: number) => {
    setIsRollingDice(true);
    let ticks = 0;
    const iv = setInterval(() => {
      ticks += 1;
      setDisplayDiceValue(((ticks * 2 + Math.floor(Math.random() * 6)) % 6) + 1);
      if (ticks >= 4) {
        clearInterval(iv);
        setDisplayDiceValue(finalValue);
        setIsRollingDice(false);
      }
    }, 65);
  }, []);

  const handleRoll = useCallback(() => {
    if (!gameState || gameState.phase !== 'awaiting_roll' || isAnimatingMove || isRollingDice) return;
    if (lobby?.code && socketRef.current) {
      const active = gameState.players[gameState.currentTurnIndex];
      if (active.id !== localPlayerIdRef.current) return;
      socketRef.current.emit('game:roll', {
        code: lobby.code,
        playerId: localPlayerIdRef.current,
      });
      return;
    }

    desiAudio.playKaudiRattle();
    const rolled = rollForCurrentTurn(gameState);
    triggerDiceTumble(rolled.lastRoll?.value ?? 1);
    setGameState(rolled);
    setDisplayState(rolled);
  }, [gameState, isAnimatingMove, isRollingDice, lobby?.code, triggerDiceTumble]);

  const handleSelectToken = useCallback(
    (tokenId: string) => {
      if (!gameState || gameState.phase !== 'awaiting_move' || isAnimatingMove) return;
      if (lobby?.code && socketRef.current) {
        const active = gameState.players[gameState.currentTurnIndex];
        if (active.id !== localPlayerIdRef.current) return;
        socketRef.current.emit('game:move', {
          code: lobby.code,
          playerId: localPlayerIdRef.current,
          tokenId,
        });
        return;
      }

      void commitMoveWithHop(gameState, tokenId);
    },
    [gameState, isAnimatingMove, lobby?.code, commitMoveWithHop],
  );

  // Auto-move single legal choice for snappy mobile UX
  useEffect(() => {
    if (
      !autoMoveSingle ||
      !gameState ||
      isAnimatingMove ||
      gameState.phase !== 'awaiting_move' ||
      gameState.legalMoves.length !== 1
    ) {
      return;
    }
    const active = gameState.players[gameState.currentTurnIndex];
    if (active.isBot) return;
    if (lobby?.code && active.id !== localPlayerIdRef.current) return;

    const t = setTimeout(() => {
      handleSelectToken(gameState.legalMoves[0].tokenId);
    }, 320);
    return () => clearTimeout(t);
  }, [autoMoveSingle, gameState, isAnimatingMove, lobby?.code, handleSelectToken]);

  // Offline Bot Turn Automation
  useEffect(() => {
    if (!gameState || lobby?.code || isAnimatingMove || isRollingDice || gameState.phase === 'finished') return;
    const active = gameState.players[gameState.currentTurnIndex];
    if (!active?.isBot) return;

    const timer = setTimeout(() => {
      if (gameState.phase === 'awaiting_roll') {
        desiAudio.playKaudiRattle();
        const rolled = rollForCurrentTurn(gameState);
        triggerDiceTumble(rolled.lastRoll?.value ?? 1);
        setGameState(rolled);
        setDisplayState(rolled);
      } else if (gameState.phase === 'awaiting_move') {
        const chosen = chooseBotMove(gameState, active.botDifficulty);
        if (chosen) {
          void commitMoveWithHop(gameState, chosen.tokenId);
        }
      }
    }, 650);

    return () => clearTimeout(timer);
  }, [gameState, lobby?.code, isAnimatingMove, isRollingDice, commitMoveWithHop, triggerDiceTumble]);

  // Turn Timer Countdown
  useEffect(() => {
    if (!gameState || gameState.phase === 'finished' || gameState.config.turnTimerSec === 0) {
      setTimerRemaining(null);
      return;
    }

    setTimerRemaining(gameState.config.turnTimerSec);
    const interval = setInterval(() => {
      setTimerRemaining((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          if (!lobby?.code && !isAnimatingMove) {
            if (gameState.phase === 'awaiting_roll') {
              const rolled = rollForCurrentTurn(gameState);
              setGameState(rolled);
              setDisplayState(rolled);
            } else if (gameState.phase === 'awaiting_move' && gameState.legalMoves.length > 0) {
              void commitMoveWithHop(gameState, gameState.legalMoves[0].tokenId);
            }
          }
          return gameState.config.turnTimerSec;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [gameState, lobby?.code, isAnimatingMove, commitMoveWithHop]);

  // Award Coins + Record Match + Frequency-capped Interstitial on Match Finish
  useEffect(() => {
    if (!gameState || gameState.phase !== 'finished') return;
    if (matchRewardRecordedRef.current === gameState.matchId) return;
    matchRewardRecordedRef.current = gameState.matchId;

    const winnerId = gameState.winnerIds[0];
    const localPlayerWon =
      winnerId === 'local_0' || winnerId === localPlayerIdRef.current;
    const reward = localPlayerWon ? 100 : 25;

    updateProgression((prev) => ({
      ...prev,
      coins: prev.coins + reward,
      wins: prev.wins + (localPlayerWon ? 1 : 0),
      matchesPlayed: prev.matchesPlayed + 1,
    }));

    void adMobManager.showCappedInterstitial();

    fetch(`${getRaceApiBaseUrl()}/api/matches/record`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: playerName,
        gameKey: gameState.gameKey,
        won: localPlayerWon,
      }),
    }).catch(() => {
      // Offline mode: local progression already saved
    });
  }, [gameState, playerName, updateProgression]);

  // Auto-hide reaction & event banners
  useEffect(() => {
    if (!floatingReaction) return;
    const t = setTimeout(() => setFloatingReaction(null), 2600);
    return () => clearTimeout(t);
  }, [floatingReaction]);

  useEffect(() => {
    if (!eventBanner) return;
    const t = setTimeout(() => setEventBanner(null), 2000);
    return () => clearTimeout(t);
  }, [eventBanner]);

  const handleClaimDailyBonus = () => {
    if (!canClaimDailyBonus(progression)) return;
    const bonus = 150;
    updateProgression((prev) => ({
      ...prev,
      coins: prev.coins + bonus,
      lastDailyClaimDate: getTodayKey(),
    }));
    desiAudio.playVictoryChime();
    setEventBanner(`+${bonus} Daily Coins!`);
  };

  const triggerRewarded = async (): Promise<boolean> => {
    let rewarded = false;
    await adMobManager.showRewardedAd(() => {
      rewarded = true;
    });
    return rewarded;
  };

  const handleRewardedCoins = async (amount: number, placement: string) => {
    if (adBusy) return;
    setAdBusy(true);
    const rewarded = await triggerRewarded();
    setAdBusy(false);
    if (rewarded) {
      updateProgression((prev) => ({ ...prev, coins: prev.coins + amount }));
      desiAudio.playVictoryChime();
      if (placement === 'match_double') setDoubleClaimedForMatch(true);
    }
  };

  const handleUnlockTheme = async (key: BoardThemeKey, viaAd: boolean) => {
    if (progression.unlockedThemes.includes(key)) {
      setThemeKey(key);
      return;
    }
    const cost = THEME_COSTS[key];
    if (viaAd) {
      if (adBusy) return;
      setAdBusy(true);
      const rewarded = await triggerRewarded();
      setAdBusy(false);
      if (rewarded) {
        updateProgression((p) => ({ ...p, unlockedThemes: [...p.unlockedThemes, key] }));
        setThemeKey(key);
        desiAudio.playVictoryChime();
      }
      return;
    }
    if (progression.coins >= cost) {
      updateProgression((p) => ({
        ...p,
        coins: p.coins - cost,
        unlockedThemes: [...p.unlockedThemes, key],
      }));
      setThemeKey(key);
      desiAudio.playVictoryChime();
    }
  };

  const handleUnlockSkin = async (key: TokenSkinKey, viaAd: boolean) => {
    if (progression.unlockedSkins.includes(key)) {
      setTokenSkin(key);
      return;
    }
    const cost = SKIN_COSTS[key];
    if (viaAd) {
      if (adBusy) return;
      setAdBusy(true);
      const rewarded = await triggerRewarded();
      setAdBusy(false);
      if (rewarded) {
        updateProgression((p) => ({ ...p, unlockedSkins: [...p.unlockedSkins, key] }));
        setTokenSkin(key);
        desiAudio.playVictoryChime();
      }
      return;
    }
    if (progression.coins >= cost) {
      updateProgression((p) => ({
        ...p,
        coins: p.coins - cost,
        unlockedSkins: [...p.unlockedSkins, key],
      }));
      setTokenSkin(key);
      desiAudio.playVictoryChime();
    }
  };

  const sendReaction = (text: string) => {
    if (lobby?.code && socketRef.current) {
      socketRef.current.emit('room:reaction', {
        code: lobby.code,
        playerId: localPlayerIdRef.current,
        name: playerName || 'You',
        text,
      });
    } else {
      setFloatingReaction(`${playerName || 'Player'}: "${text}"`);
    }
  };

  const boardState = displayState ?? gameState;
  const activePlayer = boardState ? boardState.players[boardState.currentTurnIndex] : null;
  const activeDiceVal = isRollingDice
    ? displayDiceValue
    : boardState?.lastRoll?.value ?? displayDiceValue;

  const cornerLayout = useMemo(() => {
    if (!boardState) {
      return {
        top: [] as Array<{ player: PlayerState; align: 'left' | 'right' }>,
        bottom: [] as Array<{ player: PlayerState; align: 'left' | 'right' }>,
      };
    }
    const ps = boardState.players;
    if (ps.length === 2) {
      return {
        top: [{ player: ps[0], align: 'left' as const }],
        bottom: [{ player: ps[1], align: 'right' as const }],
      };
    }
    if (ps.length === 3) {
      return {
        top: [
          { player: ps[0], align: 'left' as const },
          { player: ps[1], align: 'right' as const },
        ],
        bottom: [{ player: ps[2], align: 'right' as const }],
      };
    }
    if (ps.length === 4) {
      return {
        top: [
          { player: ps[0], align: 'left' as const },
          { player: ps[1], align: 'right' as const },
        ],
        bottom: [
          { player: ps[3], align: 'left' as const },
          { player: ps[2], align: 'right' as const },
        ],
      };
    }
    return {
      top: ps.slice(0, 3).map((p, i) => ({ player: p, align: (i === 2 ? 'right' : 'left') as 'left' | 'right' })),
      bottom: ps.slice(3).map((p, i) => ({ player: p, align: (i >= 1 ? 'right' : 'left') as 'left' | 'right' })),
    };
  }, [boardState]);

  const coreGamesMeta = useMemo(
    () =>
      (['ludo', 'ashta', 'moksha', 'pachisi', 'vimaanam'] as GameKey[]).map((key) => ({
        key,
        playableNow: key === 'ludo' || key === 'ashta' || key === 'moksha',
        label: GAME_LABELS[key][lang],
      })),
    [lang],
  );

  return (
    <div
      className="min-h-screen flex flex-col text-amber-50 transition-colors duration-300 pb-20 sm:pb-6"
      style={{ background: theme.appBg }}
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-amber-200/10 bg-black/45 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-orange-700 flex items-center justify-center shadow-lg">
                <Crown className="w-4 h-4 text-amber-50" />
              </div>
              <div>
                <h1 className="text-sm sm:text-base font-extrabold tracking-tight leading-none">
                  Kaudi &amp; Chaupar
                </h1>
                <p className="text-[10px] text-amber-200/70">Desi Race &amp; Dice Hub</p>
              </div>
            </div>

            {/* Unified Hub Switcher */}
            <nav
              aria-label="Arena Hub Switcher"
              className="flex items-center rounded-xl border border-amber-200/15 bg-black/35 p-0.5 text-[10px] font-bold sm:text-[11px]"
            >
              <Link
                href="/"
                className="rounded-lg px-2 py-1 text-amber-200/80 transition hover:bg-white/10 hover:text-amber-50 sm:px-2.5"
              >
                Home
              </Link>
              <Link
                href="/strategy"
                className="rounded-lg px-2 py-1 text-amber-200/80 transition hover:bg-white/10 hover:text-amber-50 sm:px-2.5"
              >
                Brain &amp; Strategy
              </Link>
              <span className="rounded-lg bg-amber-500 px-2 py-1 text-amber-950 shadow-sm sm:px-2.5">
                Race &amp; Dice
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-1.5">
            <ApkDownloadButton compact />
            {!isNativeApp && (
              <button
                type="button"
                onClick={() => setEarlyModalOpen(true)}
                className="px-2.5 py-1 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-[11px] font-extrabold flex items-center gap-1 shadow"
                title="Download Android App (Early User)"
              >
                <Download className="w-3 h-3" />
                <span>{earlyEmail ? 'Early User ✓' : 'Get App'}</span>
              </button>
            )}
            {/* Coin Wallet Pill */}
            <div className="px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-400/35 text-xs font-extrabold text-amber-200 flex items-center gap-1">
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              <span>{progression.coins}</span>
            </div>

            {canClaimDailyBonus(progression) && (
              <button
                type="button"
                onClick={handleClaimDailyBonus}
                className="px-2 py-1 rounded-full bg-emerald-500 text-emerald-950 text-[11px] font-extrabold flex items-center gap-1 animate-pulse"
                title="Claim Daily Bonus"
              >
                <Gift className="w-3 h-3" />
                <span className="hidden sm:inline">Daily +150</span>
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                setLang((l) => (l === 'hinglish' ? 'hi' : l === 'hi' ? 'en' : 'hinglish'))
              }
              className="px-2 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-semibold flex items-center gap-1"
            >
              <Globe className="w-3.5 h-3.5 text-amber-300" />
              <span>{lang === 'hinglish' ? 'Hinglish' : lang === 'hi' ? 'हिन्दी' : 'EN'}</span>
            </button>

            <button
              type="button"
              onClick={() => setSfxOn((v) => !v)}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/15"
              title="Toggle Desi ASMR SFX"
            >
              {sfxOn ? (
                <Volume2 className="w-4 h-4 text-amber-300" />
              ) : (
                <VolumeX className="w-4 h-4 text-zinc-400" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setHapticsOn((v) => !v)}
              className={`p-1.5 rounded-lg ${hapticsOn ? 'bg-white/10 text-amber-300' : 'bg-white/5 text-zinc-500'}`}
              title="Toggle Haptics"
            >
              <Smartphone className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Desktop Nav Pills (mobile uses fixed bottom bar) */}
        <nav className="hidden sm:flex max-w-7xl mx-auto px-6 pb-2.5 items-center gap-2">
          {[
            { id: 'hub', label: 'Games Hub' },
            { id: 'arena', label: 'Live Board', disabled: !boardState },
            { id: 'customize', label: 'Themes & Skins' },
            { id: 'leaderboard', label: 'Leaderboard' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={item.disabled}
              onClick={() => setTab(item.id as ActiveTab)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                tab === item.id
                  ? 'bg-amber-500 text-amber-950 shadow'
                  : 'bg-white/8 text-amber-100/80 hover:bg-white/15 disabled:opacity-35'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 space-y-5">
        {tab === 'hub' && (
          <>
            {/* 1-Tap Quick Play Presets for Instant Mobile Onboarding */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5" />
                  1-Tap Instant Play
                </h2>
                <span className="text-[11px] text-amber-200/70">Offline Ready</span>
              </div>
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={() => startQuickPreset('ludo_4p')}
                  className="p-2.5 sm:p-4 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-amber-950 text-left shadow-lg active:scale-[0.98] transition hover:brightness-105 flex flex-col justify-between"
                >
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider opacity-75">🎲 Ludo</span>
                    <p className="font-black text-xs sm:text-base leading-tight mt-0.5">4P Express</p>
                  </div>
                  <p className="text-[10px] sm:text-xs font-semibold opacity-85 mt-1 leading-tight">
                    2 Gotis • 20s
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => startQuickPreset('ashta_5x5')}
                  className="p-2.5 sm:p-4 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white text-left shadow-lg active:scale-[0.98] transition hover:brightness-105 flex flex-col justify-between"
                >
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-emerald-100">🐚 Kaudi</span>
                    <p className="font-black text-xs sm:text-base leading-tight mt-0.5">5×5 Ashta</p>
                  </div>
                  <p className="text-[10px] sm:text-xs text-emerald-100 mt-1 leading-tight">
                    4 Shells • Fast
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => startQuickPreset('moksha_50')}
                  className="p-2.5 sm:p-4 rounded-2xl bg-gradient-to-br from-rose-500 to-red-700 text-white text-left shadow-lg active:scale-[0.98] transition hover:brightness-105 flex flex-col justify-between"
                >
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-rose-100">🐍 Sprint</span>
                    <p className="font-black text-xs sm:text-base leading-tight mt-0.5">1–50 Saanp</p>
                  </div>
                  <p className="text-[10px] sm:text-xs text-rose-100 mt-1 leading-tight">
                    Bonus Ladder
                  </p>
                </button>
              </div>
            </section>

            {/* Compact Grid of All 5 Core Games — Tap any game to configure in popup */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-amber-300/90">
                  All Games (Tap to Setup)
                </h2>
                <button
                  type="button"
                  onClick={() => setSetupModalOpen(true)}
                  className="text-xs font-semibold text-amber-300 hover:underline flex items-center gap-1"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                  <span>Quick Setup</span>
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-3.5">
                {coreGamesMeta.map((g) => {
                  const isSelected = selectedGame === g.key;
                  const iconBadge =
                    g.key === 'ludo'
                      ? '🎲'
                      : g.key === 'ashta'
                        ? '🐚'
                        : g.key === 'moksha'
                          ? '🐍'
                          : g.key === 'pachisi'
                            ? '👑'
                            : '🧭';
                  return (
                    <button
                      key={g.key}
                      type="button"
                      onClick={() => {
                        if (g.key === 'ludo' || g.key === 'ashta' || g.key === 'moksha') {
                          setSelectedGame(g.key);
                          setSetupModalOpen(true);
                        } else if (g.key === 'pachisi' || g.key === 'vimaanam') {
                          setPreviewGame(g.key);
                        }
                      }}
                      className={`w-full text-left p-3 sm:p-4 rounded-2xl border transition flex flex-col justify-between gap-2.5 ${
                        isSelected && g.playableNow
                          ? 'border-amber-400 bg-amber-500/20 shadow-lg'
                          : 'border-white/10 bg-black/30 hover:bg-black/45 hover:border-amber-400/40'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1.5 mb-1.5">
                          <span className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center text-sm shrink-0">
                            {iconBadge}
                          </span>
                          <span
                            className={`text-[9px] sm:text-[10px] px-2 py-0.5 rounded-full font-bold shrink-0 ${
                              g.playableNow
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-amber-500/15 text-amber-300'
                            }`}
                          >
                            {g.playableNow ? 'Play' : 'Soon'}
                          </span>
                        </div>
                        <span className="font-extrabold text-xs sm:text-sm leading-snug block">
                          {g.label.title}
                        </span>
                        <p className="text-[11px] text-amber-100/70 mt-1 leading-snug line-clamp-2">
                          {g.label.subtitle}
                        </p>
                      </div>

                      <div className="pt-1.5 border-t border-white/10 text-[10px] sm:text-[11px] font-bold text-amber-300">
                        {g.playableNow ? 'Select Rules →' : 'Preview →'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Early Access Android Download Banner (Web Only) */}
            {!isNativeApp && (
              <section
                className="rounded-2xl border border-emerald-400/30 p-3.5 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                style={{ background: 'linear-gradient(120deg, rgba(16,185,129,0.16), rgba(217,119,6,0.14))' }}
              >
                <div>
                  <p className="text-xs sm:text-sm font-extrabold text-emerald-200 flex items-center gap-1.5">
                    <Download className="w-4 h-4 text-emerald-400" />
                    Download Kaudi &amp; Chaupar Android App
                  </p>
                  <p className="text-[11px] sm:text-xs text-amber-100/80 mt-0.5">
                    {earlyEmail
                      ? `Registered (${earlyEmail}) — Play Store Beta link jald hi bhejenge!`
                      : 'Early User banein: apna email dein aur Play Store Beta download link + 500 Bonus Coins paayein.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEarlyModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-extrabold text-xs shrink-0 shadow"
                >
                  {earlyEmail ? 'Early User Joined ✓' : 'Become Early User'}
                </button>
              </section>
            )}

            {/* User Query / Feedback & Admin Link Strip */}
            <section className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-xs">
              <div className="flex items-center gap-2 text-amber-100/80">
                <MessageSquarePlus className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Have a bug, rule suggestion, or question?</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setQueryModalOpen(true)}
                  className="px-3 py-1.5 rounded-xl bg-amber-500 text-amber-950 font-extrabold text-xs"
                >
                  Send Query
                </button>
                <Link
                  href="/admin"
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 font-semibold text-xs text-amber-200/85"
                >
                  Admin
                </Link>
              </div>
            </section>
          </>
        )}

        {tab === 'arena' && boardState && (
          <div className={fullStage ? 'max-w-3xl mx-auto space-y-3' : 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-start'}>
            {/* Board Column (Spacious Full Mode) */}
            <div className={`${fullStage ? '' : 'lg:col-span-8'} flex flex-col items-center gap-2.5 relative`}>
              {/* Arena Action Toolbar */}
              <div className="w-full max-w-[600px] flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTab('hub')}
                    className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/15 text-[11px] font-bold flex items-center gap-1"
                  >
                    <ArrowLeft className="w-3 h-3" />
                    <span>Games</span>
                  </button>
                  <span className="text-xs sm:text-sm font-extrabold text-amber-200">
                    {GAME_LABELS[boardState.gameKey][lang].title}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIs3dView((v) => !v)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                      is3dView
                        ? 'bg-amber-500/25 border-amber-400/50 text-amber-200'
                        : 'bg-white/10 border-white/15 text-amber-100/75'
                    }`}
                  >
                    3D: {is3dView ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFullStage((v) => !v)}
                    className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border border-white/15 bg-white/10 hover:bg-white/15"
                    title="Toggle Full Board Focus"
                  >
                    {fullStage ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
                    <span>{fullStage ? 'Show Panel' : 'Full Mode'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRestartCurrentMatch}
                    className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/10 hover:bg-white/20 border border-white/15 text-amber-100 flex items-center gap-1"
                    title="Restart match"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Restart</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setArenaSettingsOpen(true)}
                    className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500 text-amber-950 flex items-center gap-1 shadow"
                  >
                    <Settings2 className="w-3 h-3" />
                    <span>Settings</span>
                  </button>
                </div>
              </div>

              {floatingReaction && (
                <div className="absolute top-12 z-20 px-4 py-1.5 rounded-full bg-amber-400 text-amber-950 font-bold text-xs shadow-xl animate-bounce">
                  {floatingReaction}
                </div>
              )}

              {eventBanner && (
                <div className="absolute top-22 z-20 px-4 py-1.5 rounded-full bg-emerald-400 text-emerald-950 font-black text-xs shadow-xl">
                  {eventBanner}
                </div>
              )}

              {activePlayer && boardState.phase !== 'finished' && (
                <div className="w-full max-w-[600px] text-center">
                  <span className="inline-block px-3 py-1 rounded-full bg-black/40 border border-white/10 text-[11px] font-semibold text-amber-100/90">
                    {activePlayer.isBot
                      ? `${activePlayer.name} (Bot) is playing...`
                      : boardState.phase === 'awaiting_roll'
                        ? `${activePlayer.name}'s turn — Tap your corner ${boardState.gameKey === 'ashta' ? 'Kaudi' : 'Dice'}!`
                        : `Rolled ${boardState.lastRoll?.label ?? ''} — Tap a glowing goti (target ringed on board)`}
                  </span>
                </div>
              )}

              {/* Top Corner Player Dice Pods */}
              {boardState.phase !== 'finished' && (
                <div className="w-full max-w-[600px] flex items-center justify-between gap-2">
                  {cornerLayout.top.length === 1 && cornerLayout.top[0].align === 'right' && <div />}
                  {cornerLayout.top.map(({ player, align }) => (
                    <CornerPlayerPod
                      key={player.id}
                      player={player}
                      isTurn={activePlayer?.id === player.id}
                      canRoll={
                        boardState.phase === 'awaiting_roll' &&
                        !isAnimatingMove &&
                        !isRollingDice &&
                        (!lobby?.code || player.id === localPlayerIdRef.current)
                      }
                      isRolling={isRollingDice}
                      diceValue={activeDiceVal}
                      lastRoll={boardState.lastRoll}
                      gameKey={boardState.gameKey}
                      timerRemaining={activePlayer?.id === player.id ? timerRemaining : null}
                      align={align}
                      onRoll={handleRoll}
                    />
                  ))}
                  {cornerLayout.top.length === 1 && cornerLayout.top[0].align === 'left' && <div />}
                </div>
              )}

              <div className="w-full flex justify-center board-3d-stage py-1">
                {boardState.gameKey === 'ludo' && (
                  <LudoBoardSvg
                    state={boardState}
                    theme={theme}
                    tokenSkin={tokenSkin}
                    is3d={is3dView}
                    onSelectToken={handleSelectToken}
                  />
                )}
                {boardState.gameKey === 'ashta' && (
                  <AshtaBoardSvg
                    state={boardState}
                    theme={theme}
                    tokenSkin={tokenSkin}
                    is3d={is3dView}
                    onSelectToken={handleSelectToken}
                  />
                )}
                {boardState.gameKey === 'moksha' && (
                  <MokshaBoardSvg
                    state={boardState}
                    theme={theme}
                    tokenSkin={tokenSkin}
                    is3d={is3dView}
                    onSelectToken={handleSelectToken}
                  />
                )}
              </div>

              {/* Bottom Corner Player Dice Pods */}
              {boardState.phase !== 'finished' && (
                <div className="w-full max-w-[600px] flex items-center justify-between gap-2">
                  {cornerLayout.bottom.length === 1 && cornerLayout.bottom[0].align === 'right' && <div />}
                  {cornerLayout.bottom.map(({ player, align }) => (
                    <CornerPlayerPod
                      key={player.id}
                      player={player}
                      isTurn={activePlayer?.id === player.id}
                      canRoll={
                        boardState.phase === 'awaiting_roll' &&
                        !isAnimatingMove &&
                        !isRollingDice &&
                        (!lobby?.code || player.id === localPlayerIdRef.current)
                      }
                      isRolling={isRollingDice}
                      diceValue={activeDiceVal}
                      lastRoll={boardState.lastRoll}
                      gameKey={boardState.gameKey}
                      timerRemaining={activePlayer?.id === player.id ? timerRemaining : null}
                      align={align}
                      onRoll={handleRoll}
                    />
                  ))}
                  {cornerLayout.bottom.length === 1 && cornerLayout.bottom[0].align === 'left' && <div />}
                </div>
              )}

              {boardState.phase === 'finished' && (
                <div className="w-full rounded-2xl border border-amber-400/50 bg-amber-500/20 p-4 text-center space-y-3">
                  <div className="flex items-center justify-center gap-2 text-amber-300 font-extrabold text-lg">
                    <Crown className="w-6 h-6" />
                    <span>
                      {boardState.players.find((p) => p.id === boardState.winnerIds[0])?.name ??
                        'Winner'}{' '}
                      Won!
                    </span>
                  </div>
                  <p className="text-xs text-amber-100/85">
                    Coins earned added to your wallet!
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {!doubleClaimedForMatch && (
                      <button
                        type="button"
                        disabled={adBusy}
                        onClick={() => void handleRewardedCoins(100, 'match_double')}
                        className="px-4 py-2 rounded-xl bg-emerald-500 text-emerald-950 font-extrabold text-xs flex items-center gap-1.5"
                      >
                        <Video className="w-3.5 h-3.5" />
                        <span>{adBusy ? 'Loading Ad...' : 'Watch Ad (+100 Coins)'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleRestartCurrentMatch}
                      className="px-4 py-2 rounded-xl bg-amber-500 text-amber-950 font-bold text-xs flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Play Again
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('hub')}
                      className="px-4 py-2 rounded-xl bg-white/10 font-bold text-xs"
                    >
                      Games Hub
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Sidebar: Players, Reactions & Feed */}
            {!fullStage && (
              <aside className="lg:col-span-4 space-y-3.5">
              <div
                className="rounded-2xl border border-white/10 p-4 space-y-2"
                style={{ background: theme.surfaceBg }}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Players ({boardState.players.length})
                  </h3>
                  <button
                    type="button"
                    onClick={handleRestartCurrentMatch}
                    className="text-xs text-amber-200/80 hover:text-amber-100 flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Restart
                  </button>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
                  {boardState.players.map((p, idx) => {
                    const isTurn =
                      idx === boardState.currentTurnIndex && boardState.phase !== 'finished';
                    const doneCount = p.tokens.filter((t) => t.finished).length;
                    return (
                      <div
                        key={p.id}
                        className={`px-3 py-2 rounded-xl border flex items-center justify-between ${
                          isTurn ? 'border-amber-400 bg-amber-500/15' : 'border-white/10 bg-black/25'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: PLAYER_PALETTE[p.color].hex }}
                          />
                          <span className="text-xs font-bold truncate">
                            {p.name} {p.isBot ? '🤖' : ''}
                          </span>
                        </div>
                        <span className="text-[11px] text-amber-200/80 font-mono">
                          {p.finishedRank ? `#${p.finishedRank}` : `${doneCount}/${p.tokens.length}`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {(!lobby || lobby.chatEnabled) && (
                <div
                  className="rounded-2xl border border-white/10 p-3.5 space-y-2"
                  style={{ background: theme.surfaceBg }}
                >
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Quick Reactions
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_REACTIONS.map((phrase) => (
                      <button
                        key={phrase}
                        type="button"
                        onClick={() => sendReaction(phrase)}
                        className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-amber-500/30 text-xs font-medium"
                      >
                        {phrase}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div
                className="rounded-2xl border border-white/10 p-3.5 space-y-1.5"
                style={{ background: theme.surfaceBg }}
              >
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Akhada Feed
                </h3>
                <div className="max-h-32 overflow-y-auto space-y-1 text-xs text-amber-100/80">
                  {[...boardState.logs].reverse().map((log) => (
                    <p key={log.id} className="border-b border-white/5 pb-1">
                      {log.message}
                    </p>
                  ))}
                </div>
              </div>
              </aside>
            )}
          </div>
        )}

        {tab === 'customize' && (
          <div className="space-y-6">
            {/* Daily Spin / Rewarded Coins Card */}
            <section
              className="rounded-2xl border border-amber-400/30 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
              style={{ background: theme.surfaceBg }}
            >
              <div>
                <h2 className="text-sm font-extrabold text-amber-200 flex items-center gap-1.5">
                  <Gift className="w-4 h-4 text-amber-400" />
                  Daily Khazana &amp; Free Coins
                </h2>
                <p className="text-xs text-amber-100/75 mt-0.5">
                  Unlock Royal Brass &amp; Neon Festival themes with match wins or Rewarded Ads.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={!canClaimDailyBonus(progression)}
                  onClick={handleClaimDailyBonus}
                  className="px-3.5 py-2 rounded-xl bg-emerald-500 disabled:bg-white/10 disabled:text-zinc-400 text-emerald-950 font-bold text-xs"
                >
                  {canClaimDailyBonus(progression) ? 'Claim +150 Daily' : 'Claimed Today'}
                </button>
                <button
                  type="button"
                  disabled={adBusy}
                  onClick={() => void handleRewardedCoins(100, 'store_bonus')}
                  className="px-3.5 py-2 rounded-xl bg-amber-500 text-amber-950 font-bold text-xs flex items-center gap-1.5"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>{adBusy ? 'Ad...' : 'Free +100 (Ad)'}</span>
                </button>
              </div>
            </section>

            {/* Board Themes */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-amber-300" />
                <h2 className="text-base font-bold">Board Themes (Modern Heritage)</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {Object.values(RACE_BOARD_THEMES).map((t) => {
                  const unlocked = progression.unlockedThemes.includes(t.key);
                  const cost = THEME_COSTS[t.key];
                  return (
                    <div
                      key={t.key}
                      className={`p-4 rounded-2xl border space-y-2.5 ${
                        themeKey === t.key
                          ? 'border-amber-400 ring-2 ring-amber-400/40'
                          : 'border-white/10'
                      }`}
                      style={{ background: t.surfaceBg }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm flex items-center gap-1.5">
                          {!unlocked && <Lock className="w-3.5 h-3.5 text-amber-300" />}
                          {t.name}
                        </span>
                        <span
                          className="w-6 h-6 rounded-full border-2 border-white/40"
                          style={{ backgroundColor: t.boardBg }}
                        />
                      </div>
                      <p className="text-xs text-amber-100/75">{t.tagline}</p>
                      {unlocked ? (
                        <button
                          type="button"
                          onClick={() => setThemeKey(t.key)}
                          className={`w-full py-1.5 rounded-xl text-xs font-bold ${
                            themeKey === t.key
                              ? 'bg-amber-500 text-amber-950'
                              : 'bg-white/10 hover:bg-white/20'
                          }`}
                        >
                          {themeKey === t.key ? 'Equipped' : 'Equip Theme'}
                        </button>
                      ) : (
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            disabled={progression.coins < cost}
                            onClick={() => void handleUnlockTheme(t.key, false)}
                            className="flex-1 py-1.5 rounded-xl bg-amber-500 disabled:bg-white/10 disabled:text-zinc-400 text-amber-950 text-xs font-bold"
                          >
                            {cost} Coins
                          </button>
                          <button
                            type="button"
                            disabled={adBusy}
                            onClick={() => void handleUnlockTheme(t.key, true)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-500/25 text-emerald-200 text-xs font-bold"
                          >
                            Watch Ad
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Token Skins */}
            <section className="space-y-3">
              <h2 className="text-base font-bold">Dice &amp; Goti Token Skins</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {(Object.entries(TOKEN_SKINS) as Array<[TokenSkinKey, { name: string; desc: string }]>).map(
                  ([key, meta]) => {
                    const unlocked = progression.unlockedSkins.includes(key);
                    const cost = SKIN_COSTS[key];
                    return (
                      <div
                        key={key}
                        className={`p-4 rounded-2xl border space-y-2.5 ${
                          tokenSkin === key
                            ? 'border-amber-400 bg-amber-500/20'
                            : 'border-white/10 bg-black/25'
                        }`}
                      >
                        <p className="font-bold text-sm flex items-center gap-1.5">
                          {!unlocked && <Lock className="w-3.5 h-3.5 text-amber-300" />}
                          {meta.name}
                        </p>
                        <p className="text-xs text-amber-100/75">{meta.desc}</p>
                        {unlocked ? (
                          <button
                            type="button"
                            onClick={() => setTokenSkin(key)}
                            className={`w-full py-1.5 rounded-xl text-xs font-bold ${
                              tokenSkin === key ? 'bg-amber-500 text-amber-950' : 'bg-white/10'
                            }`}
                          >
                            {tokenSkin === key ? 'Equipped' : 'Equip'}
                          </button>
                        ) : (
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              disabled={progression.coins < cost}
                              onClick={() => void handleUnlockSkin(key, false)}
                              className="flex-1 py-1.5 rounded-xl bg-amber-500 disabled:bg-white/10 disabled:text-zinc-400 text-amber-950 text-xs font-bold"
                            >
                              {cost}c
                            </button>
                            <button
                              type="button"
                              disabled={adBusy}
                              onClick={() => void handleUnlockSkin(key, true)}
                              className="px-2.5 py-1.5 rounded-xl bg-emerald-500/25 text-emerald-200 text-xs font-bold"
                            >
                              Ad
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  },
                )}
              </div>
            </section>
          </div>
        )}

        {tab === 'leaderboard' && (
          <div
            className="rounded-2xl border border-white/10 p-4 sm:p-5 space-y-4"
            style={{ background: theme.surfaceBg }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-300" />
                <h2 className="text-base font-bold">Unified Leaderboard</h2>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(['all', 'ludo', 'ashta', 'moksha'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setLbGame(g)}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold uppercase ${
                      lbGame === g ? 'bg-amber-500 text-amber-950' : 'bg-white/10'
                    }`}
                  >
                    {g}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setLbPeriod((p) => (p === 'weekly' ? 'all_time' : 'weekly'))}
                  className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-200"
                >
                  {lbPeriod === 'weekly' ? 'Weekly' : 'All-Time'}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-amber-200/75">
                    <th className="py-2 pr-3">Rank</th>
                    <th className="py-2 pr-3">Player</th>
                    <th className="py-2 pr-3">Desi Badge</th>
                    <th className="py-2 pr-3">ELO</th>
                    <th className="py-2 pr-3">Wins</th>
                    <th className="py-2">Streak</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.map((row) => (
                    <tr key={`${row.rank}_${row.username}`} className="border-b border-white/5">
                      <td className="py-2.5 pr-3 font-extrabold text-amber-300">#{row.rank}</td>
                      <td className="py-2.5 pr-3 font-semibold">{row.username}</td>
                      <td className="py-2.5 pr-3">
                        <span className="px-2 py-0.5 rounded-full text-xs bg-amber-500/20 text-amber-200">
                          {row.badge}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 font-mono">{row.elo}</td>
                      <td className="py-2.5 pr-3">{row.wins}</td>
                      <td className="py-2.5">{row.winStreak} 🔥</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Mobile Bottom Tab Bar (Capacitor & Mobile Viewport Friendly) */}
      <nav className="sm:hidden fixed bottom-0 inset-x-0 z-30 border-t border-amber-200/15 bg-black/85 backdrop-blur-lg safe-pb">
        <div className="grid grid-cols-4 px-2 pt-2">
          {[
            { id: 'hub', label: 'Games', icon: Gamepad2, disabled: false },
            { id: 'arena', label: 'Board', icon: Play, disabled: !boardState },
            { id: 'customize', label: 'Skins', icon: Palette, disabled: false },
            { id: 'leaderboard', label: 'Ranks', icon: Trophy, disabled: false },
          ].map(({ id, label, icon: Icon, disabled }) => (
            <button
              key={id}
              type="button"
              disabled={disabled}
              onClick={() => setTab(id as ActiveTab)}
              className={`flex flex-col items-center gap-0.5 py-1 text-[11px] font-semibold ${
                tab === id
                  ? 'text-amber-400'
                  : 'text-amber-100/65 disabled:opacity-30'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* Game Setup & Room Popup Modal */}
      {setupModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-4">
          <div
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-amber-400/35 p-4 sm:p-5 space-y-4 shadow-2xl"
            style={{ background: '#23140B' }}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Settings2 className="w-5 h-5 text-amber-300" />
                <div>
                  <h2 className="font-extrabold text-base leading-tight">
                    {GAME_LABELS[selectedGame][lang].title}
                  </h2>
                  <p className="text-[11px] text-amber-200/75">Choose Mode, Players &amp; Rules</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSetupModalOpen(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Game Switch inside popup */}
            <div className="grid grid-cols-3 gap-1.5">
              {(['ludo', 'ashta', 'moksha'] as const).map((gk) => (
                <button
                  key={gk}
                  type="button"
                  onClick={() => setSelectedGame(gk)}
                  className={`py-1.5 px-2 rounded-xl text-xs font-bold border truncate ${
                    selectedGame === gk
                      ? 'border-amber-400 bg-amber-500 text-amber-950'
                      : 'border-white/10 bg-black/30 text-amber-100/80'
                  }`}
                >
                  {gk === 'ludo' ? 'Custom Ludo' : gk === 'ashta' ? 'Ashta Chamma' : 'Saanp-Seedhi'}
                </button>
              ))}
            </div>

            {/* 4 Play Modes */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'vs_bot', label: 'vs Bot', icon: Bot },
                { id: 'pass_and_play', label: 'Pass & Play', icon: Users },
                { id: 'private_room', label: 'Friends Room', icon: Wifi },
                { id: 'quick_match', label: 'Quick Match', icon: Sparkles },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPlayMode(id as PlayMode)}
                  className={`p-2.5 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1 transition ${
                    playMode === id
                      ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                      : 'border-white/10 bg-black/25 text-amber-100/75'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {/* Player Name + Count */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-amber-200/80 mb-1">
                  Your Name
                </label>
                <input
                  value={localNames[0]}
                  onChange={(e) => {
                    const next = [...localNames];
                    next[0] = e.target.value;
                    setLocalNames(next);
                  }}
                  maxLength={18}
                  className="w-full px-3 py-2 rounded-xl bg-black/35 border border-white/15 text-sm outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-amber-200/80 mb-1">
                  Players ({selectedGame === 'ashta' ? '2–4' : '2–6'})
                </label>
                <div className="flex gap-1.5">
                  {(selectedGame === 'ashta' ? [2, 3, 4] : [2, 3, 4, 5, 6]).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setPlayerCount(n)}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold border ${
                        playerCount === n
                          ? 'bg-amber-500 text-amber-950 border-amber-400'
                          : 'bg-black/30 border-white/10'
                      }`}
                    >
                      {n}P
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Pass-and-Play Names + Bot/Timer */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {playMode === 'pass_and_play' ? (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-amber-200/80">
                    Humans on Phone ({humanCount} Real + {playerCount - humanCount} Bots)
                  </label>
                  <input
                    type="range"
                    min={1}
                    max={playerCount}
                    value={humanCount}
                    onChange={(e) => setHumanCount(Number(e.target.value))}
                    className="w-full accent-amber-500"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    {Array.from({ length: humanCount - 1 }, (_, i) => i + 1).map((seatIdx) => (
                      <input
                        key={seatIdx}
                        value={localNames[seatIdx] ?? `Player ${seatIdx + 1}`}
                        onChange={(e) => {
                          const next = [...localNames];
                          next[seatIdx] = e.target.value;
                          setLocalNames(next);
                        }}
                        maxLength={14}
                        placeholder={`Player ${seatIdx + 1}`}
                        className="px-2.5 py-1.5 rounded-lg bg-black/35 border border-white/10 text-xs"
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-amber-200/80 mb-1">
                    Bot Difficulty
                  </label>
                  <div className="flex gap-1.5">
                    {(['easy', 'medium', 'hard'] as BotDifficulty[]).map((diff) => (
                      <button
                        key={diff}
                        type="button"
                        onClick={() => setBotDifficulty(diff)}
                        className={`flex-1 py-2 rounded-xl text-xs font-bold capitalize border ${
                          botDifficulty === diff
                            ? 'bg-amber-500 text-amber-950 border-amber-400'
                            : 'bg-black/30 border-white/10'
                        }`}
                      >
                        {diff}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-amber-200/80 mb-1">
                  Turn Timer
                </label>
                <div className="flex gap-1.5">
                  {([0, 10, 20] as const).map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setTurnTimerSec(sec)}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold border ${
                        turnTimerSec === sec
                          ? 'bg-amber-500 text-amber-950 border-amber-400'
                          : 'bg-black/30 border-white/10'
                      }`}
                    >
                      {sec === 0 ? 'Unlimited' : `${sec}s`}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Per-game Options */}
            {selectedGame === 'ludo' && (
              <div className="rounded-xl bg-black/25 border border-white/10 p-3 grid grid-cols-3 gap-2">
                <div>
                  <span className="text-[11px] text-amber-100/75 block mb-1">Gotis</span>
                  <div className="flex gap-1">
                    {([1, 2, 3, 4] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setLudoGotis(g)}
                        className={`flex-1 py-1 rounded text-xs font-bold ${
                          ludoGotis === g ? 'bg-amber-500 text-amber-950' : 'bg-white/10'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="text-[11px] text-amber-100/75 block mb-1">Mode</span>
                  <div className="flex gap-1">
                    {(['classic', 'express'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setLudoMode(m)}
                        className={`flex-1 py-1 rounded text-[11px] font-bold capitalize ${
                          ludoMode === m ? 'bg-amber-500 text-amber-950' : 'bg-white/10'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="text-[11px] text-amber-100/75 block mb-1">Safe Stars</span>
                  <button
                    type="button"
                    onClick={() => setLudoSafeZones((v) => !v)}
                    className={`w-full py-1 rounded text-xs font-bold ${
                      ludoSafeZones ? 'bg-emerald-500/30 text-emerald-200' : 'bg-white/10'
                    }`}
                  >
                    {ludoSafeZones ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>
            )}

            {selectedGame === 'ashta' && (
              <div className="rounded-xl bg-black/25 border border-white/10 p-3 grid grid-cols-3 gap-2">
                <div>
                  <span className="text-[11px] text-amber-100/75 block mb-1">Grid</span>
                  <div className="flex gap-1">
                    {([5, 7] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setAshtaBoardSize(sz)}
                        className={`flex-1 py-1 rounded text-xs font-bold ${
                          ashtaBoardSize === sz ? 'bg-amber-500 text-amber-950' : 'bg-white/10'
                        }`}
                      >
                        {sz}×{sz}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="text-[11px] text-amber-100/75 block mb-1">Gotis</span>
                  <div className="flex gap-1">
                    {([2, 3, 4] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setAshtaGotis(g)}
                        className={`flex-1 py-1 rounded text-xs font-bold ${
                          ashtaGotis === g ? 'bg-amber-500 text-amber-950' : 'bg-white/10'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="text-[11px] text-amber-100/75 block mb-1">Kill Rule</span>
                  <button
                    type="button"
                    onClick={() => setAshtaCaptureRequired((v) => !v)}
                    className={`w-full py-1 rounded text-[11px] font-bold ${
                      ashtaCaptureRequired ? 'bg-emerald-500/30 text-emerald-200' : 'bg-white/10'
                    }`}
                  >
                    {ashtaCaptureRequired ? 'Kill Req' : 'Free'}
                  </button>
                </div>
              </div>
            )}

            {selectedGame === 'moksha' && (
              <div className="rounded-xl bg-black/25 border border-white/10 p-3 grid grid-cols-3 gap-2">
                <div>
                  <span className="text-[11px] text-amber-100/75 block mb-1">Board</span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setMokshaBoardMode('classic_100')}
                      className={`flex-1 py-1 rounded text-[11px] font-bold ${
                        mokshaBoardMode === 'classic_100' ? 'bg-amber-500 text-amber-950' : 'bg-white/10'
                      }`}
                    >
                      100
                    </button>
                    <button
                      type="button"
                      onClick={() => setMokshaBoardMode('fast_50')}
                      className={`flex-1 py-1 rounded text-[11px] font-bold ${
                        mokshaBoardMode === 'fast_50' ? 'bg-amber-500 text-amber-950' : 'bg-white/10'
                      }`}
                    >
                      50
                    </button>
                  </div>
                </div>
                <div>
                  <span className="text-[11px] text-amber-100/75 block mb-1">Gotis</span>
                  <div className="flex gap-1">
                    {([1, 2] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setMokshaGotis(g)}
                        className={`flex-1 py-1 rounded text-xs font-bold ${
                          mokshaGotis === g ? 'bg-amber-500 text-amber-950' : 'bg-white/10'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="text-[11px] text-amber-100/75 block mb-1">Ladder Bonus</span>
                  <button
                    type="button"
                    onClick={() => setMokshaBonusLadder((v) => !v)}
                    className={`w-full py-1 rounded text-xs font-bold ${
                      mokshaBonusLadder ? 'bg-emerald-500/30 text-emerald-200' : 'bg-white/10'
                    }`}
                  >
                    {mokshaBonusLadder ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>
            )}

            {/* Launch Actions */}
            {(playMode === 'private_room' || playMode === 'quick_match') && (
              <div className="flex items-center gap-2">
                <input
                  value={serverUrlInput}
                  onChange={(e) => {
                    setServerUrlInput(e.target.value);
                    setRaceApiBaseUrl(e.target.value);
                  }}
                  placeholder="Server URL (e.g. http://192.168.1.10:4005)"
                  className="flex-1 px-3 py-1.5 rounded-xl bg-black/35 border border-white/15 text-xs font-mono"
                />
                <span className="text-[10px] text-amber-200/70 shrink-0">LAN/API URL</span>
              </div>
            )}

            {playMode === 'private_room' ? (
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    onClick={() => connectAndJoinOnline('create')}
                    className="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-amber-950 font-extrabold text-sm shadow-lg"
                  >
                    Create Private Room
                  </button>
                  <div className="flex gap-2 flex-1">
                    <input
                      value={roomCodeInput}
                      onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                      placeholder="6-Digit Code"
                      maxLength={6}
                      className="flex-1 px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-sm font-mono uppercase"
                    />
                    <button
                      type="button"
                      onClick={() => connectAndJoinOnline('join')}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-bold text-sm"
                    >
                      Join
                    </button>
                  </div>
                </div>

                {lobby && (
                  <PrivateLobbyCard
                    code={lobby.code}
                    gameTitle={GAME_LABELS[selectedGame][lang].title}
                    hostPlayerId={lobby.hostPlayerId}
                    localPlayerId={localPlayerIdRef.current}
                    maxPlayers={lobby.maxPlayers}
                    chatEnabled={lobby.chatEnabled}
                    members={lobby.members}
                    onToggleChat={(enabled) =>
                      socketRef.current?.emit('room:toggle_chat', {
                        code: lobby.code,
                        playerId: localPlayerIdRef.current,
                        chatEnabled: enabled,
                      })
                    }
                    onStartMatch={() =>
                      socketRef.current?.emit('room:start', {
                        code: lobby.code,
                        playerId: localPlayerIdRef.current,
                      })
                    }
                  />
                )}
              </div>
            ) : playMode === 'quick_match' ? (
              <button
                type="button"
                onClick={() => connectAndJoinOnline('quick_match')}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-amber-950 font-extrabold text-sm flex items-center justify-center gap-2 shadow-xl"
              >
                <Wifi className="w-4 h-4" />
                <span>Find Online Match (7s Auto-Bot Fallback)</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => launchOfflineConfig(buildActiveConfig())}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-amber-950 font-extrabold text-sm flex items-center justify-center gap-2 shadow-xl"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>
                  Start {playMode === 'pass_and_play' ? 'Pass & Play' : 'Offline vs Bot'}
                </span>
              </button>
            )}

            {onlineStatus && (
              <p className="text-xs text-amber-200 bg-black/35 border border-amber-400/25 rounded-xl px-3 py-2">
                {onlineStatus}
              </p>
            )}
          </div>
        </div>
      )}

      <ArenaSettingsModal
        open={arenaSettingsOpen}
        onClose={() => setArenaSettingsOpen(false)}
        lang={lang}
        onChangeLang={setLang}
        themeKey={themeKey}
        onSelectTheme={setThemeKey}
        tokenSkin={tokenSkin}
        onSelectSkin={setTokenSkin}
        progression={progression}
        is3dView={is3dView}
        onToggle3d={() => setIs3dView((v) => !v)}
        autoMoveSingle={autoMoveSingle}
        onToggleAutoMove={() => setAutoMoveSingle((v) => !v)}
        fullStage={fullStage}
        onToggleFullStage={() => setFullStage((v) => !v)}
        sfxOn={sfxOn}
        onToggleSfx={() => setSfxOn((v) => !v)}
        hapticsOn={hapticsOn}
        onToggleHaptics={() => setHapticsOn((v) => !v)}
        onOpenGameSetup={() => setSetupModalOpen(true)}
        onRestartMatch={handleRestartCurrentMatch}
      />

      <RulesPreviewModal gameKey={previewGame} onClose={() => setPreviewGame(null)} />
      <EarlyUserModal
        open={earlyModalOpen}
        onClose={() => setEarlyModalOpen(false)}
        savedEmail={earlyEmail}
        onRegistered={(email) => {
          setEarlyEmail(email);
          if (typeof window !== 'undefined') {
            window.localStorage.setItem('desi_race_early_email_v1', email);
          }
        }}
      />
      <UserQueryModal
        open={queryModalOpen}
        onClose={() => setQueryModalOpen(false)}
        defaultName={playerName}
        appSource="desi_race"
      />
    </div>
  );
}
