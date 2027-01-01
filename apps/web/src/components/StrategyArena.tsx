'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  applyBaghBakriMove,
  applyChaturangaMove,
  applyChessMove,
  applyKaooaMove,
  applyNavakankariMove,
  applyPallanguzhiMove,
  createBaghBakriState,
  createChaturangaState,
  createChessState,
  createKaooaState,
  createNavakankariState,
  createPallanguzhiState,
  GAME_ROSTER,
  getBaghBakriBotMove,
  getChaturangaBotMove,
  getChessBotMove,
  getKaooaBotMove,
  getNavakankariBotMove,
  getPallanguzhiBotMove,
  type BaghBakriMove,
  type BaghBakriSide,
  type BaghBakriState,
  type BaghBakriVariant,
  type BotDifficulty,
  type ChaturangaMode,
  type ChaturangaMove,
  type ChaturangaState,
  type ChessMoveInput,
  type ChessState,
  type GameKey,
  type KaooaMove,
  type KaooaSide,
  type KaooaState,
  type NavakankariMove,
  type NavakankariState,
  type NavakankariVariant,
  type PallanguzhiDirection,
  type PallanguzhiMove,
  type PallanguzhiState,
  type TimeControlKey,
} from '@desi-brain/game-engine';
import {
  ArrowLeft,
  BookOpen,
  Bot,
  CircleDot,
  Crown,
  Eye,
  EyeOff,
  Flame,
  Globe,
  Grid3x3,
  MessageSquarePlus,
  Play,
  RefreshCw,
  RotateCcw,
  Settings2,
  Share2,
  Shield,
  Sparkles,
  Star,
  Swords,
  Trophy,
  Users,
  Vibrate,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { BaghBakriBoard } from './BaghBakriBoard';
import { ApkDownloadButton } from './ApkDownloadButton';
import { Chaturanga4PBoard } from './Chaturanga4PBoard';
import { ChessBoard } from './ChessBoard';
import { KaooaBoard } from './KaooaBoard';
import { NavakankariBoard } from './NavakankariBoard';
import { PallanguzhiBoard } from './PallanguzhiBoard';
import { ThemePicker } from './ThemePicker';
import { UserQueryModal } from './UserQueryModal';
import { adMobManager } from '@/lib/admob';
import { soundHaptics } from '@/lib/audio';
import { RULE_CARDS, UI_STRINGS, type Lang } from '@/lib/i18n';
import { useAndroidShell } from '@/lib/nativeShell';
import { BOARD_THEMES, type ThemeId } from '@/lib/themes';
import { useArenaSocket } from '@/lib/useArenaSocket';

type LocalPlayMode = 'pass_and_play' | 'bot' | 'online';
type PassView = 'fixed' | 'auto_flip' | 'dual';

interface LocalStats {
  mindScore: number;
  coins: number;
  streak: number;
  bestStreak: number;
  winsByGame: Partial<Record<GameKey, number>>;
}

const DEFAULT_STATS: LocalStats = {
  mindScore: 1200,
  coins: 100,
  streak: 0,
  bestStreak: 0,
  winsByGame: {},
};

const TIME_SECONDS: Record<TimeControlKey, number | null> = {
  untimed: null,
  bullet_1m: 60,
  blitz_3m: 180,
  blitz_5m: 300,
  rapid_10m: 600,
};

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function StrategyArena() {
  const [screenMode, setScreenMode] = useState<'hub' | 'play'>('hub');
  const [setupModalOpen, setSetupModalOpen] = useState(false);
  const [queryModalOpen, setQueryModalOpen] = useState(false);
  const [activeGame, setActiveGame] = useState<GameKey>('kaooa');
  const appEdition = process.env.NEXT_PUBLIC_APP_EDITION ?? 'web';
  const [playMode, setPlayMode] = useState<LocalPlayMode>('bot');
  const [botDifficulty, setBotDifficulty] = useState<BotDifficulty>('medium');
  const [passView, setPassView] = useState<PassView>('fixed');
  const [themeId, setThemeId] = useState<ThemeId>('wooden');
  const [lang, setLang] = useState<Lang>('en');
  const [showHints, setShowHints] = useState(true);
  const [showRules, setShowRules] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [leaderboardRows, setLeaderboardRows] = useState<
    { userId: string; username: string; eloRating: number; wins: number; losses: number }[]
  >([]);
  const [soundOn, setSoundOn] = useState(true);
  const [hapticsOn, setHapticsOn] = useState(true);
  const [view3d, setView3d] = useState(true);

  const [stats, setStats] = useState<LocalStats>(DEFAULT_STATS);

  // Game-specific option state
  const [kaooaHumanSide, setKaooaHumanSide] = useState<KaooaSide>('crows');
  const [kaooaBo3, setKaooaBo3] = useState(false);
  const [kaooaSeries, setKaooaSeries] = useState<{
    human: number;
    opponent: number;
    round: number;
    seriesWinner: 'human' | 'opponent' | null;
  }>({ human: 0, opponent: 0, round: 1, seriesWinner: null });

  const [navaVariant, setNavaVariant] = useState<NavakankariVariant>('9mens');
  const [navaFlying, setNavaFlying] = useState(true);
  const [navaHumanSide, setNavaHumanSide] = useState<'p1' | 'p2'>('p1');

  const [baghVariant, setBaghVariant] = useState<BaghBakriVariant>('standard');
  const [baghHumanSide, setBaghHumanSide] = useState<BaghBakriSide>('goat');

  const [pallaPits, setPallaPits] = useState<5 | 7>(7);
  const [pallaSeeds, setPallaSeeds] = useState<4 | 5 | 6>(5);
  const [pallaDir, setPallaDir] = useState<PallanguzhiDirection>('ccw');
  const [pallaHumanSide, setPallaHumanSide] = useState<'p1' | 'p2'>('p1');

  const [chessTimeControl, setChessTimeControl] = useState<TimeControlKey>('blitz_5m');
  const [chessClocks, setChessClocks] = useState<{ w: number; b: number }>({ w: 300, b: 300 });
  const [chessTimeoutWinner, setChessTimeoutWinner] = useState<'w' | 'b' | null>(null);
  const [chessHumanSide, setChessHumanSide] = useState<'w' | 'b'>('w');

  const [chaturangaMode, setChaturangaMode] = useState<ChaturangaMode>('4p_ffa');
  const [chaturangaHumanSide, setChaturangaHumanSide] = useState<'red' | 'green' | 'yellow' | 'blue'>('red');

  // States + undo histories
  const [kaooaState, setKaooaState] = useState<KaooaState>(() => createKaooaState());
  const [navaState, setNavaState] = useState<NavakankariState>(() =>
    createNavakankariState({ variant: '9mens', flyingRule: true }),
  );
  const [baghState, setBaghState] = useState<BaghBakriState>(() =>
    createBaghBakriState({ variant: 'standard' }),
  );
  const [pallaState, setPallaState] = useState<PallanguzhiState>(() =>
    createPallanguzhiState({ pitsPerRow: 7, seedsPerPit: 5, direction: 'ccw' }),
  );
  const [chessState, setChessState] = useState<ChessState>(() => createChessState());
  const [chaturangaState, setChaturangaState] = useState<ChaturangaState>(() =>
    createChaturangaState('4p_ffa'),
  );

  const historyRef = useRef<
    {
      state: unknown;
      kaooaSeries?: {
        human: number;
        opponent: number;
        round: number;
        seriesWinner: 'human' | 'opponent' | null;
      };
      chessClockMs?: { w: number; b: number };
    }[]
  >([]);
  const scoredMatchRef = useRef(false);
  const chessClockMsRef = useRef<{ w: number; b: number }>({ w: 300_000, b: 300_000 });
  const lastClockTickRef = useRef<number>(Date.now());
  const chessStateRef = useRef(chessState);
  chessStateRef.current = chessState;

  // Private room / online state
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [onlineRanked, setOnlineRanked] = useState(false);

  const theme = BOARD_THEMES[themeId];
  const t = UI_STRINGS[lang];

  // Hydrate persisted stats & UI preferences
  useEffect(() => {
    void adMobManager.initialize();
    void adMobManager.showBanner();
    try {
      if (typeof window !== 'undefined') {
        const gameParam = new URLSearchParams(window.location.search).get('game') as GameKey | null;
        if (
          gameParam &&
          ['kaooa', 'navakankari', 'bagh_bakri', 'pallanguzhi', 'chess', 'chaturanga_4p'].includes(
            gameParam,
          )
        ) {
          setActiveGame(gameParam);
          setSetupModalOpen(true);
        }
      }
      const saved = localStorage.getItem('desi_brain_stats_v1');
      if (saved) setStats(JSON.parse(saved) as LocalStats);
      const savedTheme = localStorage.getItem('desi_brain_theme_v1') as ThemeId | null;
      if (savedTheme && BOARD_THEMES[savedTheme]) setThemeId(savedTheme);
      const savedLang = localStorage.getItem('desi_brain_lang_v1') as Lang | null;
      if (savedLang && UI_STRINGS[savedLang]) setLang(savedLang);
    } catch {
      // ignore storage failures
    }
  }, []);

  const handleThemeChange = (nextTheme: ThemeId) => {
    setThemeId(nextTheme);
    try {
      localStorage.setItem('desi_brain_theme_v1', nextTheme);
    } catch {
      // ignore
    }
  };

  const handleLangChange = (nextLang: Lang) => {
    setLang(nextLang);
    try {
      localStorage.setItem('desi_brain_lang_v1', nextLang);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    soundHaptics.soundEnabled = soundOn;
    soundHaptics.hapticsEnabled = hapticsOn;
  }, [soundOn, hapticsOn]);

  useEffect(() => {
    if (screenMode === 'play' && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [screenMode]);

  const closeTopOverlay = useCallback(() => {
    if (setupModalOpen) {
      setSetupModalOpen(false);
    } else if (showRules) {
      setShowRules(false);
    } else if (screenMode === 'play') {
      setScreenMode('hub');
    }
  }, [setupModalOpen, showRules, screenMode]);
  useAndroidShell(themeId, setupModalOpen || showRules || screenMode === 'play', closeTopOverlay);

  const handleRemoteState = useCallback((gameKey: GameKey, remoteState: unknown) => {
    if (!remoteState) return;
    if (gameKey === 'kaooa') setKaooaState(remoteState as KaooaState);
    else if (gameKey === 'navakankari') setNavaState(remoteState as NavakankariState);
    else if (gameKey === 'bagh_bakri') setBaghState(remoteState as BaghBakriState);
    else if (gameKey === 'pallanguzhi') setPallaState(remoteState as PallanguzhiState);
    else if (gameKey === 'chess') setChessState(remoteState as ChessState);
    else if (gameKey === 'chaturanga_4p') setChaturangaState(remoteState as ChaturangaState);
  }, []);

  const socket = useArenaSocket(playMode === 'online', activeGame, handleRemoteState);

  const recordMatchOutcome = useCallback(
    (gameKey: GameKey, winner: string | null, humanSide: string) => {
      if (!winner || scoredMatchRef.current) return;
      void adMobManager.showCappedInterstitial();
      // Only alter Mind Score & Win Streak in vs Bot or live Online matches (not local Pass & Play)
      if (playMode === 'pass_and_play') return;
      scoredMatchRef.current = true;

      if (winner === 'draw') {
        setStats((prev) => {
          const next: LocalStats = { ...prev, coins: (prev.coins ?? 100) + 5 };
          try {
            localStorage.setItem('desi_brain_stats_v1', JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
        return;
      }
      const isTeamRyWin = winner === 'team_ry' && (humanSide === 'red' || humanSide === 'yellow');
      const isTeamGbWin = winner === 'team_gb' && (humanSide === 'green' || humanSide === 'blue');
      const won = winner === humanSide || isTeamRyWin || isTeamGbWin;

      setStats((prev) => {
        const nextStreak = won ? prev.streak + 1 : 0;
        const next: LocalStats = {
          mindScore: Math.max(800, prev.mindScore + (won ? 18 : -10)),
          coins: (prev.coins ?? 100) + (won ? 15 : 0),
          streak: nextStreak,
          bestStreak: Math.max(prev.bestStreak, nextStreak),
          winsByGame: {
            ...prev.winsByGame,
            [gameKey]: (prev.winsByGame[gameKey] ?? 0) + (won ? 1 : 0),
          },
        };
        try {
          localStorage.setItem('desi_brain_stats_v1', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    [playMode],
  );

  const resetActiveMatch = useCallback(
    (swapSides = false) => {
      if (playMode === 'online' && swapSides) {
        socket.requestRematch();
        scoredMatchRef.current = false;
        return;
      }

      historyRef.current = [];
      scoredMatchRef.current = false;
      setChessTimeoutWinner(null);

      if (activeGame === 'kaooa') {
        if (swapSides) {
          setKaooaHumanSide((s) => (s === 'crows' ? 'vulture' : 'crows'));
        }
        if (!swapSides || kaooaSeries.seriesWinner) {
          setKaooaSeries({ human: 0, opponent: 0, round: 1, seriesWinner: null });
        } else if (kaooaBo3) {
          setKaooaSeries((prev) => ({ ...prev, round: Math.min(3, prev.round + 1) }));
        }
        setKaooaState(createKaooaState());
      } else if (activeGame === 'navakankari') {
        if (swapSides) setNavaHumanSide((s) => (s === 'p1' ? 'p2' : 'p1'));
        setNavaState(createNavakankariState({ variant: navaVariant, flyingRule: navaFlying }));
      } else if (activeGame === 'bagh_bakri') {
        if (swapSides) setBaghHumanSide((s) => (s === 'goat' ? 'tiger' : 'goat'));
        setBaghState(createBaghBakriState({ variant: baghVariant }));
      } else if (activeGame === 'pallanguzhi') {
        if (swapSides) setPallaHumanSide((s) => (s === 'p1' ? 'p2' : 'p1'));
        setPallaState(
          createPallanguzhiState({
            pitsPerRow: pallaPits,
            seedsPerPit: pallaSeeds,
            direction: pallaDir,
          }),
        );
      } else if (activeGame === 'chess') {
        if (swapSides) setChessHumanSide((s) => (s === 'w' ? 'b' : 'w'));
        const secs = TIME_SECONDS[chessTimeControl] ?? 300;
        chessClockMsRef.current = { w: secs * 1000, b: secs * 1000 };
        lastClockTickRef.current = Date.now();
        setChessClocks({ w: secs, b: secs });
        setChessState(createChessState());
      } else if (activeGame === 'chaturanga_4p') {
        if (swapSides) {
          setChaturangaHumanSide((s) =>
            s === 'red' ? 'green' : s === 'green' ? 'yellow' : s === 'yellow' ? 'blue' : 'red',
          );
        }
        setChaturangaState(createChaturangaState(chaturangaMode));
      }
    },
    [
      playMode,
      socket,
      activeGame,
      kaooaBo3,
      kaooaSeries.seriesWinner,
      navaVariant,
      navaFlying,
      baghVariant,
      pallaPits,
      pallaSeeds,
      pallaDir,
      chessTimeControl,
      chaturangaMode,
    ],
  );

  // Sync variant config changes automatically
  useEffect(() => {
    setNavaState(createNavakankariState({ variant: navaVariant, flyingRule: navaFlying }));
    historyRef.current = [];
    scoredMatchRef.current = false;
  }, [navaVariant, navaFlying]);

  useEffect(() => {
    setBaghState(createBaghBakriState({ variant: baghVariant }));
    historyRef.current = [];
    scoredMatchRef.current = false;
  }, [baghVariant]);

  useEffect(() => {
    setPallaState(
      createPallanguzhiState({ pitsPerRow: pallaPits, seedsPerPit: pallaSeeds, direction: pallaDir }),
    );
    historyRef.current = [];
    scoredMatchRef.current = false;
  }, [pallaPits, pallaSeeds, pallaDir]);

  useEffect(() => {
    const secs = TIME_SECONDS[chessTimeControl] ?? 300;
    chessClockMsRef.current = { w: secs * 1000, b: secs * 1000 };
    lastClockTickRef.current = Date.now();
    setChessClocks({ w: secs, b: secs });
    setChessTimeoutWinner(null);
    setChessState(createChessState());
    historyRef.current = [];
    scoredMatchRef.current = false;
  }, [chessTimeControl, playMode]);

  useEffect(() => {
    setChaturangaState(createChaturangaState(chaturangaMode));
    historyRef.current = [];
    scoredMatchRef.current = false;
  }, [chaturangaMode]);

  // Steady 250ms Chess clock tick (accurately deducts sub-second moves without StrictMode side-effects)
  useEffect(() => {
    if (activeGame !== 'chess' || playMode === 'online') return;
    if (TIME_SECONDS[chessTimeControl] === null) return;
    if (chessState.winner || chessTimeoutWinner || chessState.moveCount === 0) return;

    lastClockTickRef.current = Date.now();
    const timer = setInterval(() => {
      const now = Date.now();
      const elapsed = now - lastClockTickRef.current;
      lastClockTickRef.current = now;

      const side = chessStateRef.current.turn;
      const nextMs = Math.max(0, chessClockMsRef.current[side] - elapsed);
      chessClockMsRef.current = { ...chessClockMsRef.current, [side]: nextMs };

      const wSec = Math.ceil(chessClockMsRef.current.w / 1000);
      const bSec = Math.ceil(chessClockMsRef.current.b / 1000);
      setChessClocks((prev) =>
        prev.w === wSec && prev.b === bSec ? prev : { w: wSec, b: bSec },
      );

      if (nextMs === 0) {
        const opp: 'w' | 'b' = side === 'w' ? 'b' : 'w';
        setChessTimeoutWinner(opp);
        soundHaptics.playAlert();
      }
    }, 250);

    return () => clearInterval(timer);
  }, [activeGame, playMode, chessTimeControl, chessState.winner, chessState.moveCount, chessTimeoutWinner]);

  useEffect(() => {
    if (chessTimeoutWinner) {
      recordMatchOutcome('chess', chessTimeoutWinner, chessHumanSide);
    }
  }, [chessTimeoutWinner, chessHumanSide, recordMatchOutcome]);

  // Move handlers
  const handleKaooaMove = (move: KaooaMove) => {
    if (playMode === 'online') {
      socket.sendMove(move);
      return;
    }
    historyRef.current.push({ state: kaooaState, kaooaSeries });
    const res = applyKaooaMove(kaooaState, move);
    if (!res.valid) {
      historyRef.current.pop();
      return;
    }
    setKaooaState(res.state);
    if (res.captured) soundHaptics.playCapture();
    else soundHaptics.playTap();
    if (res.state.winner) {
      soundHaptics.playAlert();
      if (kaooaBo3 && res.state.winner !== 'draw') {
        const humanWonRound = res.state.winner === kaooaHumanSide;
        setKaooaSeries((prev) => {
          const nextHuman = prev.human + (humanWonRound ? 1 : 0);
          const nextOpp = prev.opponent + (humanWonRound ? 0 : 1);
          const seriesWinner = nextHuman >= 2 ? 'human' : nextOpp >= 2 ? 'opponent' : null;
          return { ...prev, human: nextHuman, opponent: nextOpp, seriesWinner };
        });
      }
      recordMatchOutcome('kaooa', res.state.winner, kaooaHumanSide);
    }
  };

  const handleNavaMove = (move: NavakankariMove) => {
    if (playMode === 'online') {
      socket.sendMove(move);
      return;
    }
    historyRef.current.push({ state: navaState });
    const res = applyNavakankariMove(navaState, move);
    if (!res.valid) {
      historyRef.current.pop();
      return;
    }
    setNavaState(res.state);
    if (res.captured || res.formedMill) soundHaptics.playCapture();
    else soundHaptics.playTap();
    if (res.state.winner) {
      soundHaptics.playAlert();
      recordMatchOutcome('navakankari', res.state.winner, navaHumanSide);
    }
  };

  const handleBaghMove = (move: BaghBakriMove) => {
    if (playMode === 'online') {
      socket.sendMove(move);
      return;
    }
    historyRef.current.push({ state: baghState });
    const res = applyBaghBakriMove(baghState, move);
    if (!res.valid) {
      historyRef.current.pop();
      return;
    }
    setBaghState(res.state);
    if (res.captured) soundHaptics.playCapture();
    else soundHaptics.playTap();
    if (res.state.winner) {
      soundHaptics.playAlert();
      recordMatchOutcome('bagh_bakri', res.state.winner, baghHumanSide);
    }
  };

  const handlePallaMove = (move: PallanguzhiMove) => {
    if (playMode === 'online') {
      socket.sendMove(move);
      return;
    }
    historyRef.current.push({ state: pallaState });
    const res = applyPallanguzhiMove(pallaState, move);
    if (!res.valid) {
      historyRef.current.pop();
      return;
    }
    setPallaState(res.state);
    if (res.captured) soundHaptics.playCapture();
    else soundHaptics.playTap();
    if (res.state.winner) {
      soundHaptics.playAlert();
      recordMatchOutcome('pallanguzhi', res.state.winner, pallaHumanSide);
    }
  };

  const handleChessMove = (move: ChessMoveInput) => {
    if (playMode === 'online') {
      socket.sendMove(move);
      return;
    }
    historyRef.current.push({ state: chessState, chessClockMs: { ...chessClockMsRef.current } });
    const res = applyChessMove(chessState, move);
    if (!res.valid) {
      historyRef.current.pop();
      return;
    }
    setChessState(res.state);
    if (res.state.inCheck || res.state.winner) soundHaptics.playAlert();
    else if (res.captured) soundHaptics.playCapture();
    else soundHaptics.playTap();
    if (res.state.winner) {
      recordMatchOutcome('chess', res.state.winner, chessHumanSide);
    }
  };

  const handleChaturangaMove = (move: ChaturangaMove) => {
    if (playMode === 'online') {
      socket.sendMove(move);
      return;
    }
    historyRef.current.push({ state: chaturangaState });
    const res = applyChaturangaMove(chaturangaState, move);
    if (!res.valid) {
      historyRef.current.pop();
      return;
    }
    setChaturangaState(res.state);
    if (res.captured) soundHaptics.playCapture();
    else soundHaptics.playTap();
    if (res.state.winner) {
      soundHaptics.playAlert();
      recordMatchOutcome('chaturanga_4p', res.state.winner, chaturangaHumanSide);
    }
  };

  // Record online wins cleanly when server pushes finished state
  useEffect(() => {
    if (playMode !== 'online' || !socket.mySide) return;
    const winner =
      activeGame === 'kaooa'
        ? kaooaState.winner
        : activeGame === 'navakankari'
          ? navaState.winner
          : activeGame === 'bagh_bakri'
            ? baghState.winner
            : activeGame === 'pallanguzhi'
              ? pallaState.winner
              : activeGame === 'chess'
                ? chessState.winner
                : chaturangaState.winner;
    if (winner) {
      recordMatchOutcome(activeGame, winner, socket.mySide);
    } else {
      scoredMatchRef.current = false;
    }
  }, [
    playMode,
    socket.mySide,
    activeGame,
    kaooaState.winner,
    navaState.winner,
    baghState.winner,
    pallaState.winner,
    chessState.winner,
    chaturangaState.winner,
    recordMatchOutcome,
  ]);

  // Bot turn automation
  const isBotTurn = useMemo(() => {
    if (playMode !== 'bot') return false;
    if (activeGame === 'kaooa') return !kaooaState.winner && kaooaState.turn !== kaooaHumanSide;
    if (activeGame === 'navakankari') return !navaState.winner && navaState.turn !== navaHumanSide;
    if (activeGame === 'bagh_bakri') return !baghState.winner && baghState.turn !== baghHumanSide;
    if (activeGame === 'pallanguzhi') return !pallaState.winner && pallaState.turn !== pallaHumanSide;
    if (activeGame === 'chess') {
      return !chessState.winner && !chessTimeoutWinner && chessState.turn !== chessHumanSide;
    }
    if (activeGame === 'chaturanga_4p') {
      return !chaturangaState.winner && chaturangaState.turn !== chaturangaHumanSide;
    }
    return false;
  }, [
    playMode,
    activeGame,
    kaooaState,
    kaooaHumanSide,
    navaState,
    navaHumanSide,
    baghState,
    baghHumanSide,
    pallaState,
    pallaHumanSide,
    chessState,
    chessHumanSide,
    chessTimeoutWinner,
    chaturangaState,
    chaturangaHumanSide,
  ]);

  useEffect(() => {
    if (!isBotTurn) return;
    const timer = setTimeout(() => {
      if (activeGame === 'kaooa') {
        const m = getKaooaBotMove(kaooaState, botDifficulty);
        if (m) handleKaooaMove(m);
      } else if (activeGame === 'navakankari') {
        const m = getNavakankariBotMove(navaState, botDifficulty);
        if (m) handleNavaMove(m);
      } else if (activeGame === 'bagh_bakri') {
        const m = getBaghBakriBotMove(baghState, botDifficulty);
        if (m) handleBaghMove(m);
      } else if (activeGame === 'pallanguzhi') {
        const m = getPallanguzhiBotMove(pallaState, botDifficulty);
        if (m) handlePallaMove(m);
      } else if (activeGame === 'chess') {
        const m = getChessBotMove(chessState, botDifficulty);
        if (m) handleChessMove(m);
      } else if (activeGame === 'chaturanga_4p') {
        const m = getChaturangaBotMove(chaturangaState, botDifficulty);
        if (m) handleChaturangaMove(m);
      }
    }, 360);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBotTurn, activeGame, botDifficulty, kaooaState, navaState, baghState, pallaState, chessState, chaturangaState]);

  const handleUndo = () => {
    if (playMode === 'online' || historyRef.current.length === 0) return;

    const isHumanSnapshot = (snapState: unknown): boolean => {
      if (playMode !== 'bot') return true;
      const turn = (snapState as { turn: string }).turn;
      if (activeGame === 'kaooa') return turn === kaooaHumanSide;
      if (activeGame === 'navakankari') return turn === navaHumanSide;
      if (activeGame === 'bagh_bakri') return turn === baghHumanSide;
      if (activeGame === 'pallanguzhi') return turn === pallaHumanSide;
      if (activeGame === 'chess') return turn === chessHumanSide;
      if (activeGame === 'chaturanga_4p') return turn === chaturangaHumanSide;
      return true;
    };

    let popped = historyRef.current.pop();
    while (popped && !isHumanSnapshot(popped.state) && historyRef.current.length > 0) {
      popped = historyRef.current.pop();
    }
    if (!popped) return;

    scoredMatchRef.current = false;
    setChessTimeoutWinner(null);

    if (activeGame === 'kaooa') {
      setKaooaState(popped.state as KaooaState);
      if (popped.kaooaSeries) setKaooaSeries(popped.kaooaSeries);
    } else if (activeGame === 'navakankari') {
      setNavaState(popped.state as NavakankariState);
    } else if (activeGame === 'bagh_bakri') {
      setBaghState(popped.state as BaghBakriState);
    } else if (activeGame === 'pallanguzhi') {
      setPallaState(popped.state as PallanguzhiState);
    } else if (activeGame === 'chess') {
      setChessState(popped.state as ChessState);
      if (popped.chessClockMs) {
        chessClockMsRef.current = { ...popped.chessClockMs };
        lastClockTickRef.current = Date.now();
        setChessClocks({
          w: Math.ceil(popped.chessClockMs.w / 1000),
          b: Math.ceil(popped.chessClockMs.b / 1000),
        });
      }
    } else if (activeGame === 'chaturanga_4p') {
      setChaturangaState(popped.state as ChaturangaState);
    }
  };

  // Current game summary status
  const activeSummary = useMemo(() => {
    if (activeGame === 'kaooa') {
      return {
        turnLabel:
          kaooaState.turn === 'crows'
            ? `Crows' Turn (${kaooaState.crowsToPlace > 0 ? `${kaooaState.crowsToPlace} to place` : 'Slide'})`
            : `Vulture's Turn (Captured: ${kaooaState.capturedCrows}/4)`,
        moveCount: kaooaState.moveCount,
        winner: kaooaState.winner,
        winReason: kaooaState.winReason,
        flipped: playMode === 'pass_and_play' && passView === 'auto_flip' && kaooaState.turn === 'vulture',
      };
    }
    if (activeGame === 'navakankari') {
      return {
        turnLabel: `${navaState.turn === 'p1' ? 'Player 1' : 'Player 2'} · ${
          navaState.phase === 'removing'
            ? 'Mill! Remove opponent stone'
            : navaState.phase === 'placing'
              ? `Place (${navaState.piecesToPlace[navaState.turn]} left)`
              : 'Move Stone'
        }`,
        moveCount: navaState.moveCount,
        winner: navaState.winner,
        winReason: navaState.winReason,
        flipped: playMode === 'pass_and_play' && passView === 'auto_flip' && navaState.turn === 'p2',
      };
    }
    if (activeGame === 'bagh_bakri') {
      return {
        turnLabel:
          baghState.turn === 'goat'
            ? `Goats' Turn (${baghState.goatsToPlace > 0 ? `${baghState.goatsToPlace} to place` : 'Slide'})`
            : `Tigers' Turn (Captured: ${baghState.capturedGoats}/${baghState.captureTarget})`,
        moveCount: baghState.moveCount,
        winner: baghState.winner,
        winReason: baghState.winReason,
        flipped: playMode === 'pass_and_play' && passView === 'auto_flip' && baghState.turn === 'tiger',
      };
    }
    if (activeGame === 'pallanguzhi') {
      return {
        turnLabel: `${pallaState.turn === 'p1' ? 'Player 1 (Bottom)' : 'Player 2 (Top)'} · Pick a Pit`,
        moveCount: pallaState.moveCount,
        winner: pallaState.winner,
        winReason: pallaState.winReason,
        flipped: false,
      };
    }
    if (activeGame === 'chess') {
      const winner = chessTimeoutWinner ?? chessState.winner;
      const winReason = chessTimeoutWinner ? 'Time Out' : chessState.winReason;
      return {
        turnLabel: `${chessState.turn === 'w' ? 'White' : 'Black'} to Move${chessState.inCheck ? ' · CHECK!' : ''}`,
        moveCount: chessState.moveCount,
        winner,
        winReason,
        flipped: playMode === 'pass_and_play' && passView === 'auto_flip' && chessState.turn === 'b',
      };
    }
    return {
      turnLabel: `${chaturangaState.turn.toUpperCase()} Army's Turn`,
      moveCount: chaturangaState.moveCount,
      winner: chaturangaState.winner,
      winReason: chaturangaState.winReason,
      flipped: false,
    };
  }, [activeGame, kaooaState, navaState, baghState, pallaState, chessState, chessTimeoutWinner, chaturangaState, playMode, passView]);

  const earnedBadges = useMemo(() => {
    const badges: string[] = [];
    if ((stats.winsByGame.bagh_bakri ?? 0) >= 1) badges.push('Bagh Shikari');
    if ((stats.winsByGame.navakankari ?? 0) >= 1) badges.push('Char-Bhar Guru');
    if ((stats.winsByGame.chaturanga_4p ?? 0) >= 1 || (stats.winsByGame.chess ?? 0) >= 1) {
      badges.push('Maha Chaturanga');
    }
    if ((stats.winsByGame.kaooa ?? 0) >= 1) badges.push('Kaooa Tactician');
    return badges;
  }, [stats.winsByGame]);

  const getActiveConfig = useCallback((): Record<string, unknown> => {
    if (activeGame === 'navakankari') return { variant: navaVariant, flyingRule: navaFlying };
    if (activeGame === 'bagh_bakri') return { variant: baghVariant };
    if (activeGame === 'pallanguzhi') {
      return { pitsPerRow: pallaPits, seedsPerPit: pallaSeeds, direction: pallaDir };
    }
    if (activeGame === 'chaturanga_4p') return { mode: chaturangaMode };
    return {};
  }, [activeGame, navaVariant, navaFlying, baghVariant, pallaPits, pallaSeeds, pallaDir, chaturangaMode]);

  const isOnlineLocked = useMemo(() => {
    if (playMode !== 'online') return false;
    if (!socket.roomCode || !socket.mySide) return true;
    const minNeeded = activeGame === 'chaturanga_4p' ? 4 : 2;
    if (socket.players.length < minNeeded) return true;
    const turn =
      activeGame === 'kaooa'
        ? kaooaState.turn
        : activeGame === 'navakankari'
          ? navaState.turn
          : activeGame === 'bagh_bakri'
            ? baghState.turn
            : activeGame === 'pallanguzhi'
              ? pallaState.turn
              : activeGame === 'chess'
                ? chessState.turn
                : chaturangaState.turn;
    return turn !== socket.mySide;
  }, [
    playMode,
    socket.roomCode,
    socket.mySide,
    socket.players.length,
    activeGame,
    kaooaState.turn,
    navaState.turn,
    baghState.turn,
    pallaState.turn,
    chessState.turn,
    chaturangaState.turn,
  ]);

  const ruleCard = RULE_CARDS[activeGame][lang];
  const currentMeta = GAME_ROSTER.find((g) => g.key === activeGame)!;

  const gameIcon = (key: GameKey) => {
    switch (key) {
      case 'kaooa':
        return <Star className="h-4 w-4" />;
      case 'navakankari':
        return <Grid3x3 className="h-4 w-4" />;
      case 'bagh_bakri':
        return <Shield className="h-4 w-4" />;
      case 'pallanguzhi':
        return <CircleDot className="h-4 w-4" />;
      case 'chess':
        return <Crown className="h-4 w-4" />;
      case 'chaturanga_4p':
        return <Swords className="h-4 w-4" />;
    }
  };

  return (
    <div className={`min-h-screen transition-colors duration-300 ${theme.pageBg}`}>
      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
        {/* Header */}
        <header
          className={`mb-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 shadow-md ${theme.cardBg} ${theme.cardBorder}`}
        >
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5">
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${theme.accent}`}>
                <Crown className="h-5 w-5" />
              </span>
              <div>
                <h1 className="text-lg font-extrabold tracking-tight sm:text-2xl">{t.brandTitle}</h1>
                <p className={`text-xs sm:text-sm ${theme.textMuted}`}>{t.brandTag}</p>
              </div>
            </div>

            {/* Unified Hub Switcher */}
            {appEdition !== 'brain' && (
              <nav
                aria-label="Arena Hub Switcher"
                className={`flex items-center rounded-xl border p-0.5 text-[11px] font-bold sm:text-xs ${theme.cardBorder}`}
              >
                <Link
                  href="/"
                  className="rounded-lg px-2.5 py-1 opacity-75 transition hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10"
                >
                  Home
                </Link>
                <span className={`rounded-lg px-2.5 py-1 shadow-sm ${theme.accent}`}>
                  Brain &amp; Strategy
                </span>
                <Link
                  href="/dice"
                  className="rounded-lg px-2.5 py-1 opacity-75 transition hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10"
                >
                  Race &amp; Dice
                </Link>
              </nav>
            )}
          </div>

          {/* Stats + Quick Settings */}
          <div className="flex flex-wrap items-center gap-2">
            <div className={`flex items-center gap-3 rounded-xl border px-3 py-1.5 text-xs font-bold ${theme.cardBorder}`}>
              <span className="flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                {t.mindScore}: {stats.mindScore}
              </span>
              <span className="flex items-center gap-1">
                <Flame className="h-3.5 w-3.5 text-orange-500" />
                {t.streak}: {stats.streak}
              </span>
              <span className="text-amber-500">🪙 {stats.coins ?? 100}</span>
            </div>

            <button
              type="button"
              onClick={() => {
                const nextOpen = !showLeaderboard;
                setShowLeaderboard(nextOpen);
                if (nextOpen) {
                  const baseUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
                  void fetch(`${baseUrl}/api/leaderboard/${activeGame}`)
                    .then((r) => (r.ok ? r.json() : null))
                    .then((data: { entries?: typeof leaderboardRows } | null) => {
                      if (data?.entries) setLeaderboardRows(data.entries);
                    })
                    .catch(() => {});
                }
              }}
              title="Leaderboard"
              className={`flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition-opacity hover:opacity-85 ${
                showLeaderboard ? theme.accent : theme.cardBorder
              }`}
            >
              <Trophy className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Top</span>
            </button>

            {/* Language Selector */}
            <div className={`flex items-center gap-1 rounded-xl border px-2 py-1 text-xs ${theme.cardBorder}`}>
              <Globe className="h-3.5 w-3.5 opacity-70" />
              {(['en', 'hinglish', 'hi'] as Lang[]).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => handleLangChange(l)}
                  className={`rounded-lg px-2 py-0.5 font-semibold uppercase ${
                    lang === l ? theme.accent : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  {l === 'hi' ? 'हिं' : l}
                </button>
              ))}
            </div>

            {/* Custom High-Contrast Theme Swatch Picker */}
            <ThemePicker themeId={themeId} theme={theme} onChange={handleThemeChange} />

            <button
              type="button"
              onClick={() => setView3d((v) => !v)}
              title="Toggle 3D tabletop board"
              className={`rounded-xl border px-2.5 py-1.5 text-xs font-extrabold transition-all ${
                view3d ? theme.accent : theme.cardBorder
              }`}
            >
              3D {view3d ? 'ON' : 'OFF'}
            </button>

            <ApkDownloadButton compact />

            <button
              type="button"
              onClick={() => setSoundOn((v) => !v)}
              title="Toggle sound"
              className={`rounded-xl border p-2 transition-opacity hover:opacity-80 ${theme.cardBorder}`}
            >
              {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 opacity-50" />}
            </button>

            <button
              type="button"
              onClick={() => setHapticsOn((v) => !v)}
              title="Toggle haptics"
              className={`rounded-xl border p-2 transition-opacity hover:opacity-80 ${theme.cardBorder} ${
                hapticsOn ? '' : 'opacity-40'
              }`}
            >
              <Vibrate className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Badges Strip */}
        {earnedBadges.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
            <span className={`font-semibold ${theme.textMuted}`}>Unlocked Titles:</span>
            {earnedBadges.map((b) => (
              <span
                key={b}
                className="rounded-full bg-amber-500/20 px-2.5 py-0.5 font-bold text-amber-600 dark:text-amber-300"
              >
                ★ {b}
              </span>
            ))}
          </div>
        )}

        {/* Live Leaderboard Drawer */}
        {showLeaderboard && (
          <section className={`mb-5 rounded-2xl border p-4 text-xs shadow-sm ${theme.cardBg} ${theme.cardBorder}`}>
            <div className="mb-2 flex items-center justify-between font-extrabold">
              <span className="flex items-center gap-1.5 text-sm">
                <Trophy className="h-4 w-4 text-amber-500" />
                Leaderboard · {currentMeta.title[lang]}
              </span>
              <button
                type="button"
                onClick={() => setShowLeaderboard(false)}
                className="rounded-lg bg-black/15 px-2.5 py-1 font-bold"
              >
                Close
              </button>
            </div>
            {leaderboardRows.length > 0 ? (
              <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                {leaderboardRows.slice(0, 9).map((row, idx) => (
                  <div key={row.userId} className={`flex items-center justify-between rounded-xl border px-3 py-2 ${theme.cardBorder}`}>
                    <span className="font-bold">
                      #{idx + 1} {row.username}
                    </span>
                    <span className={theme.textMuted}>
                      {row.eloRating} Elo · {row.wins}W/{row.losses}L
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className={theme.textMuted}>
                Your Local Mind Score: <strong>{stats.mindScore}</strong> · Wins in {currentMeta.title[lang]}:{' '}
                <strong>{stats.winsByGame[activeGame] ?? 0}</strong>. Play ranked online matches to populate the global leaderboard.
              </div>
            )}
          </section>
        )}

        {/* HUB SCREEN: Spacious Game Selection Gallery */}
        {screenMode === 'hub' && (
          <section className="space-y-4">
            <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${theme.cardBg} ${theme.cardBorder}`}>
              <div>
                <h2 className="text-base font-extrabold sm:text-lg">
                  Choose a Heritage Strategy Game
                </h2>
                <p className={`text-xs ${theme.textMuted}`}>
                  Tap any board to configure Mode, Difficulty, Variant &amp; 3D Settings in a clean popup before launching Full View.
                </p>
              </div>
              {activeSummary.moveCount > 0 && (
                <button
                  type="button"
                  onClick={() => setScreenMode('play')}
                  className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold shadow-sm ${theme.accent}`}
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Resume {currentMeta.title[lang]}</span>
                </button>
              )}
            </div>

            {showRules && (
              <div className={`w-full rounded-2xl border p-4 text-xs ${theme.cardBorder} bg-amber-500/10`}>
                <div className="mb-2 flex items-center justify-between font-extrabold">
                  <span className="flex items-center gap-1.5 text-sm">
                    <BookOpen className="h-4 w-4 text-amber-500" />
                    {t.howToPlayTitle} · {currentMeta.title[lang]}
                  </span>
                  <button type="button" onClick={() => setShowRules(false)} className="rounded-lg bg-black/15 px-2.5 py-1 font-bold">
                    Close
                  </button>
                </div>
                <p className="mb-2.5 font-bold">
                  {t.winGoalLabel}: {ruleCard.goal}
                </p>
                <div className="grid gap-2 sm:grid-cols-3">
                  {ruleCard.steps.map((st, idx) => (
                    <div key={idx} className={`rounded-xl border p-2.5 ${theme.cardBg} ${theme.cardBorder}`}>
                      <div className="font-extrabold text-amber-500">
                        {t.stepPrefix} {idx + 1}: {st.title}
                      </div>
                      <p className={`mt-1 leading-relaxed ${theme.textMuted}`}>{st.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {GAME_ROSTER.map((g) => {
                const selected = g.key === activeGame;
                const gRule = RULE_CARDS[g.key][lang];
                return (
                  <div
                    key={g.key}
                    className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition-all ${
                      selected
                        ? `${theme.cardBg} ring-2 ring-amber-500 shadow-md`
                        : `${theme.cardBg} ${theme.cardBorder}`
                    } hover:-translate-y-0.5 hover:shadow-lg`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveGame(g.key);
                        historyRef.current = [];
                        scoredMatchRef.current = false;
                        setSetupModalOpen(true);
                      }}
                      className="w-full cursor-pointer text-left focus:outline-none"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-block rounded-lg bg-black/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide">
                          {g.players} · {g.estimatedMinutes}
                        </span>
                        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${theme.accent}`}>
                          {gameIcon(g.key)}
                        </span>
                      </div>
                      <h3 className="mt-3 text-base font-extrabold leading-snug">{g.title[lang]}</h3>
                      <p className={`mt-0.5 text-xs font-semibold ${theme.textMuted}`}>{g.subtitle[lang]}</p>
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed opacity-85">
                        {gRule.shortSummary}
                      </p>
                    </button>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t pt-3 text-xs" style={{ borderColor: 'rgba(128,128,128,0.18)' }}>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveGame(g.key);
                          historyRef.current = [];
                          scoredMatchRef.current = false;
                          setShowRules(true);
                        }}
                        className={`inline-flex cursor-pointer items-center gap-1 rounded-xl border px-3 py-1.5 font-bold hover:opacity-85 ${theme.cardBorder}`}
                      >
                        <BookOpen className="h-3.5 w-3.5 text-amber-500" />
                        <span>{t.howToPlayBtn}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveGame(g.key);
                          historyRef.current = [];
                          scoredMatchRef.current = false;
                          setSetupModalOpen(true);
                        }}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-1.5 font-extrabold shadow-sm ${theme.accent}`}
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>Play &amp; Setup</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Feedback Query & Admin Inbox Strip */}
            <div className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-xs ${theme.cardBg} ${theme.cardBorder}`}>
              <div className={`flex items-center gap-2 ${theme.textMuted}`}>
                <MessageSquarePlus className="h-4 w-4 text-amber-500 shrink-0" />
                <span>Have a bug, rule suggestion, or question?</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setQueryModalOpen(true)}
                  className={`rounded-xl px-3.5 py-1.5 font-extrabold ${theme.accent}`}
                >
                  Send Query
                </button>
                <Link
                  href="/admin"
                  className={`rounded-xl border px-3 py-1.5 font-bold hover:opacity-85 ${theme.cardBorder}`}
                >
                  Admin
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* FULL FOCUS PLAY SCREEN: Maximum board space without cluttered sidebars */}
        {screenMode === 'play' && (
          <main className={`mx-auto flex w-full max-w-5xl flex-col items-center gap-4 rounded-3xl border p-4 shadow-md sm:p-6 ${theme.cardBg} ${theme.cardBorder}`}>
            {/* Full-Mode Top Control & Settings Bar */}
            <div className="flex w-full flex-wrap items-center justify-between gap-2.5 border-b pb-3.5" style={{ borderColor: 'rgba(128,128,128,0.18)' }}>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setScreenMode('hub')}
                  className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition hover:opacity-85 ${theme.cardBorder}`}
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>All Games</span>
                </button>
                <div className="flex items-center gap-2">
                  <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${theme.accent}`}>
                    {gameIcon(activeGame)}
                  </span>
                  <div>
                    <div className="text-sm font-extrabold leading-tight sm:text-base">{currentMeta.title[lang]}</div>
                    <div className={`text-[11px] font-semibold ${theme.textMuted}`}>
                      {playMode === 'bot'
                        ? `Vs Bot (${botDifficulty})`
                        : playMode === 'online'
                          ? `Online Room${socket.roomCode ? ` · ${socket.roomCode}` : ''}`
                          : `Pass & Play (${passView.replace('_', ' ')})`}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setSetupModalOpen(true)}
                  className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-extrabold shadow-sm ${theme.accent}`}
                >
                  <Settings2 className="h-3.5 w-3.5" />
                  <span>Match Settings</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowHints((v) => !v)}
                  className={`flex items-center gap-1 rounded-xl border px-2.5 py-1.5 ${theme.cardBorder}`}
                >
                  {showHints ? <Eye className="h-3.5 w-3.5 text-emerald-500" /> : <EyeOff className="h-3.5 w-3.5" />}
                  <span className="hidden sm:inline">{showHints ? t.hintsOn : t.hintsOff}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowRules((v) => !v)}
                  className={`flex items-center gap-1 rounded-xl border px-2.5 py-1.5 ${theme.cardBorder}`}
                >
                  <BookOpen className="h-3.5 w-3.5 text-amber-500" />
                  <span className="hidden sm:inline">{t.rulesBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={handleUndo}
                  className={`flex items-center gap-1 rounded-xl border px-2.5 py-1.5 ${theme.cardBorder}`}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t.undo}</span>
                </button>
                <button
                  type="button"
                  onClick={() => resetActiveMatch(false)}
                  className={`flex items-center gap-1 rounded-xl border px-2.5 py-1.5 ${theme.cardBorder}`}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>{t.reset}</span>
                </button>
              </div>
            </div>

            {/* Top Status & Clocks */}
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-extrabold sm:text-base">{activeSummary.turnLabel}</div>
                <div className={`text-xs ${theme.textMuted}`}>
                  Moves: {activeSummary.moveCount}
                  {kaooaBo3 && activeGame === 'kaooa'
                    ? ` · Bo3 Round ${kaooaSeries.round}/3 (You ${kaooaSeries.human} - ${kaooaSeries.opponent} Opp)`
                    : ''}
                  {playMode === 'bot' ? ` · You: ${
                    activeGame === 'kaooa'
                      ? kaooaHumanSide
                      : activeGame === 'navakankari'
                        ? navaHumanSide
                        : activeGame === 'bagh_bakri'
                          ? baghHumanSide
                          : activeGame === 'pallanguzhi'
                            ? pallaHumanSide
                            : activeGame === 'chess'
                              ? (chessHumanSide === 'w' ? 'White' : 'Black')
                              : chaturangaHumanSide
                  }` : ''}
                  {isBotTurn ? ' · Bot thinking…' : ''}
                  {isOnlineLocked && !activeSummary.winner ? ' · Waiting on opponent/room' : ''}
                </div>
              </div>

              {activeGame === 'chess' && TIME_SECONDS[chessTimeControl] !== null && (
                <div className="flex items-center gap-2 font-mono text-xs font-extrabold">
                  <span
                    className={`rounded-lg border px-2.5 py-1 ${
                      chessState.turn === 'w' ? 'ring-2 ring-emerald-500' : 'opacity-70'
                    }`}
                  >
                    ♔ {formatClock(chessClocks.w)}
                  </span>
                  <span
                    className={`rounded-lg border px-2.5 py-1 ${
                      chessState.turn === 'b' ? 'ring-2 ring-emerald-500' : 'opacity-70'
                    }`}
                  >
                    ♚ {formatClock(chessClocks.b)}
                  </span>
                </div>
              )}
            </div>

            {/* Online Room Compact Bar (when in online mode) */}
            {playMode === 'online' && (
              <div className={`flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${theme.cardBorder}`}>
                <span className="flex items-center gap-1.5 font-bold">
                  <span className={`h-2 w-2 rounded-full ${socket.connected ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                  {socket.roomCode
                    ? `Room ${socket.roomCode}${socket.mySide ? ` (${socket.mySide.toUpperCase()})` : ''} · ${socket.players.map((p) => p.username).join(', ')}`
                    : socket.statusMessage || 'Open Match Settings to Create or Join Room'}
                </span>
                <button
                  type="button"
                  onClick={() => setSetupModalOpen(true)}
                  className={`rounded-lg px-2.5 py-1 font-bold ${theme.accent}`}
                >
                  Room Options
                </button>
              </div>
            )}

            {/* Dual-facing top banner for Pass & Play */}
            {playMode === 'pass_and_play' && passView === 'dual' && (
              <div className="w-full rotate-180 rounded-xl border border-dashed px-3 py-1.5 text-center text-xs font-bold opacity-80">
                {activeSummary.turnLabel}
              </div>
            )}

            {/* Step-by-Step How to Play Drawer */}
            {showRules && (
              <div className={`w-full rounded-2xl border p-4 text-xs ${theme.cardBorder} bg-amber-500/10`}>
                <div className="mb-2 flex items-center justify-between font-extrabold">
                  <span className="flex items-center gap-1.5 text-sm">
                    <BookOpen className="h-4 w-4 text-amber-500" />
                    {t.howToPlayTitle} · {currentMeta.title[lang]}
                  </span>
                  <button type="button" onClick={() => setShowRules(false)} className="rounded-lg bg-black/15 px-2.5 py-1 font-bold">
                    Close
                  </button>
                </div>
                <p className="mb-2.5 font-bold">
                  {t.winGoalLabel}: {ruleCard.goal}
                </p>
                <div className="grid gap-2 sm:grid-cols-3">
                  {ruleCard.steps.map((st, idx) => (
                    <div key={idx} className={`rounded-xl border p-2.5 ${theme.cardBg} ${theme.cardBorder}`}>
                      <div className="font-extrabold text-amber-500">
                        {t.stepPrefix} {idx + 1}: {st.title}
                      </div>
                      <p className={`mt-1 leading-relaxed ${theme.textMuted}`}>{st.detail}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-2.5 flex flex-col gap-1 opacity-90">
                  <span>
                    <strong>{t.controlsLabel}:</strong> {ruleCard.controls}
                  </span>
                  <span className="text-amber-500">
                    <strong>{t.proTipLabel}:</strong> {ruleCard.proTip}
                  </span>
                </div>
              </div>
            )}

            {/* "Try 1 Move" First-Move Onboarding Prompt */}
            {activeSummary.moveCount === 0 && !activeSummary.winner && (
              <div className="w-full max-w-2xl rounded-xl bg-emerald-500/15 px-3 py-2 text-center text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                Try 1 Move: {ruleCard.tryOneMove}
              </div>
            )}

            {/* Active Game Board (Spacious Full Stage) */}
            <div className="w-full py-3 sm:py-5">
              {activeGame === 'kaooa' && (
                <KaooaBoard
                  state={kaooaState}
                  theme={theme}
                  showHints={showHints}
                  disabled={isBotTurn || isOnlineLocked}
                  flipped={activeSummary.flipped}
                  view3d={view3d}
                  onMove={handleKaooaMove}
                />
              )}
              {activeGame === 'navakankari' && (
                <NavakankariBoard
                  state={navaState}
                  theme={theme}
                  showHints={showHints}
                  disabled={isBotTurn || isOnlineLocked}
                  flipped={activeSummary.flipped}
                  view3d={view3d}
                  onMove={handleNavaMove}
                />
              )}
              {activeGame === 'bagh_bakri' && (
                <BaghBakriBoard
                  state={baghState}
                  theme={theme}
                  showHints={showHints}
                  disabled={isBotTurn || isOnlineLocked}
                  flipped={activeSummary.flipped}
                  view3d={view3d}
                  onMove={handleBaghMove}
                />
              )}
              {activeGame === 'pallanguzhi' && (
                <PallanguzhiBoard
                  state={pallaState}
                  theme={theme}
                  showHints={showHints}
                  disabled={isBotTurn || isOnlineLocked}
                  view3d={view3d}
                  onMove={handlePallaMove}
                />
              )}
              {activeGame === 'chess' && (
                <ChessBoard
                  state={chessState}
                  theme={theme}
                  showHints={showHints}
                  disabled={isBotTurn || isOnlineLocked || Boolean(chessTimeoutWinner)}
                  flipped={activeSummary.flipped}
                  view3d={view3d}
                  onMove={handleChessMove}
                />
              )}
              {activeGame === 'chaturanga_4p' && (
                <Chaturanga4PBoard
                  state={chaturangaState}
                  theme={theme}
                  showHints={showHints}
                  disabled={isBotTurn || isOnlineLocked}
                  view3d={view3d}
                  onMove={handleChaturangaMove}
                />
              )}
            </div>

            {/* Post-Match Insight Banner */}
            {activeSummary.winner && (
              <div className={`flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${theme.cardBorder} bg-emerald-500/15`}>
                <div>
                  <div className="text-base font-extrabold">
                    {activeSummary.winner === 'draw'
                      ? 'Match Drawn'
                      : `Winner: ${String(activeSummary.winner).toUpperCase()}`}
                  </div>
                  <div className="text-xs opacity-85">
                    {activeSummary.winReason} · Total Moves: {activeSummary.moveCount} · Streak: {stats.streak}
                    {kaooaBo3 && activeGame === 'kaooa' && kaooaSeries.seriesWinner
                      ? ` · Bo3 Series Winner: ${kaooaSeries.seriesWinner === 'human' ? 'YOU' : 'OPPONENT'}!`
                      : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => resetActiveMatch(true)}
                  className={`rounded-xl px-4 py-2 text-xs font-extrabold ${theme.accent}`}
                >
                  {kaooaBo3 && activeGame === 'kaooa' && !kaooaSeries.seriesWinner
                    ? 'Next Bo3 Round (Swap Sides)'
                    : t.rematchSwap}
                </button>
              </div>
            )}

            {/* Compact Strategy Guide & Legend Footer below Full Stage */}
            <div className="grid w-full gap-3 border-t pt-4 text-xs sm:grid-cols-3" style={{ borderColor: 'rgba(128,128,128,0.18)' }}>
              <div className={`rounded-xl border p-3 ${theme.cardBorder}`}>
                <div className="font-extrabold text-amber-500">{t.winGoalLabel}</div>
                <p className={`mt-1 leading-relaxed ${theme.textMuted}`}>{ruleCard.goal}</p>
              </div>
              <div className={`rounded-xl border p-3 ${theme.cardBorder}`}>
                <div className="font-extrabold">{t.controlsLabel}</div>
                <p className={`mt-1 leading-relaxed ${theme.textMuted}`}>{ruleCard.controls}</p>
              </div>
              <div className={`rounded-xl border p-3 ${theme.cardBorder}`}>
                <div className="font-extrabold text-amber-500">{t.proTipLabel}</div>
                <p className={`mt-1 leading-relaxed ${theme.textMuted}`}>{ruleCard.proTip}</p>
              </div>
            </div>
          </main>
        )}

        {/* MATCH SETUP & LIVE SETTINGS POPUP MODAL */}
        {setupModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5"
            role="dialog"
            aria-modal="true"
            aria-label={`${currentMeta.title[lang]} Setup & Settings`}
          >
            <div className={`flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border shadow-2xl ${theme.cardBg} ${theme.cardBorder}`}>
              {/* Modal Header */}
              <div className="flex items-center justify-between gap-3 border-b px-5 py-4" style={{ borderColor: 'rgba(128,128,128,0.2)' }}>
                <div className="flex items-center gap-2.5">
                  <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${theme.accent}`}>
                    {gameIcon(activeGame)}
                  </span>
                  <div>
                    <h3 className="text-base font-extrabold leading-tight">{currentMeta.title[lang]}</h3>
                    <p className={`text-xs ${theme.textMuted}`}>{currentMeta.subtitle[lang]}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSetupModalOpen(false)}
                  aria-label="Close settings modal"
                  className={`rounded-xl border p-2 hover:opacity-80 ${theme.cardBorder}`}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Scrollable Options Body */}
              <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
                {/* Mode Selector */}
                <div>
                  <label className={`mb-1.5 block text-[11px] font-bold uppercase tracking-wider ${theme.textMuted}`}>
                    Game Mode
                  </label>
                  <div className="grid grid-cols-3 gap-2 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setPlayMode('pass_and_play')}
                      className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 ${
                        playMode === 'pass_and_play' ? theme.accent : theme.cardBorder
                      }`}
                    >
                      <Users className="h-4 w-4" />
                      <span>{t.passAndPlay}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlayMode('bot')}
                      className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 ${
                        playMode === 'bot' ? theme.accent : theme.cardBorder
                      }`}
                    >
                      <Bot className="h-4 w-4" />
                      <span>{t.vsBot}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlayMode('online')}
                      className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 ${
                        playMode === 'online' ? theme.accent : theme.cardBorder
                      }`}
                    >
                      <Share2 className="h-4 w-4" />
                      <span>{t.onlineRoom}</span>
                    </button>
                  </div>
                </div>

                {/* Bot Difficulty */}
                {playMode === 'bot' && (
                  <div>
                    <label className={`mb-1.5 block text-[11px] font-bold uppercase tracking-wider ${theme.textMuted}`}>
                      Bot Difficulty
                    </label>
                    <div className="grid grid-cols-3 gap-1.5 text-xs font-bold sm:grid-cols-5">
                      {(activeGame === 'chess'
                        ? (['beginner', 'easy', 'medium', 'hard', 'master'] as BotDifficulty[])
                        : (['easy', 'medium', 'hard'] as BotDifficulty[])
                      ).map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setBotDifficulty(d)}
                          className={`rounded-xl border py-1.5 capitalize ${
                            botDifficulty === d ? theme.accent : theme.cardBorder
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Offline View */}
                {playMode === 'pass_and_play' && activeGame !== 'pallanguzhi' && activeGame !== 'chaturanga_4p' && (
                  <div>
                    <label className={`mb-1.5 block text-[11px] font-bold uppercase tracking-wider ${theme.textMuted}`}>
                      Offline View
                    </label>
                    <div className="grid grid-cols-3 gap-1.5 text-xs font-bold">
                      <button
                        type="button"
                        onClick={() => setPassView('fixed')}
                        className={`rounded-xl border py-1.5 ${passView === 'fixed' ? theme.accent : theme.cardBorder}`}
                      >
                        Fixed
                      </button>
                      <button
                        type="button"
                        onClick={() => setPassView('auto_flip')}
                        className={`rounded-xl border py-1.5 ${passView === 'auto_flip' ? theme.accent : theme.cardBorder}`}
                      >
                        {t.flipTurn}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPassView('dual')}
                        className={`rounded-xl border py-1.5 ${passView === 'dual' ? theme.accent : theme.cardBorder}`}
                      >
                        {t.dualUi}
                      </button>
                    </div>
                  </div>
                )}

                {/* Game-Specific Rules & Side Selection */}
                {activeGame === 'kaooa' && (
                  <div className="space-y-3 border-t pt-3" style={{ borderColor: 'rgba(128,128,128,0.2)' }}>
                    {playMode === 'bot' && (
                      <div>
                        <label className={`mb-1 block text-[11px] font-bold uppercase ${theme.textMuted}`}>
                          Your Side
                        </label>
                        <div className="grid grid-cols-3 gap-1.5 text-xs font-bold">
                          {(['crows', 'vulture'] as KaooaSide[]).map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => setKaooaHumanSide(s)}
                              className={`rounded-xl border py-1.5 capitalize ${
                                kaooaHumanSide === s ? theme.accent : theme.cardBorder
                              }`}
                            >
                              {s}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => setKaooaHumanSide(Math.random() < 0.5 ? 'crows' : 'vulture')}
                            className={`rounded-xl border py-1.5 ${theme.cardBorder}`}
                          >
                            Random
                          </button>
                        </div>
                      </div>
                    )}
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>Match Format</span>
                      <button
                        type="button"
                        onClick={() => setKaooaBo3((v) => !v)}
                        className={`rounded-xl border px-3 py-1 ${kaooaBo3 ? theme.accent : theme.cardBorder}`}
                      >
                        {kaooaBo3 ? 'Best of 3 (Auto Swap)' : 'Single Game'}
                      </button>
                    </div>
                  </div>
                )}

                {activeGame === 'navakankari' && (
                  <div className="space-y-3 border-t pt-3" style={{ borderColor: 'rgba(128,128,128,0.2)' }}>
                    <div>
                      <label className={`mb-1 block text-[11px] font-bold uppercase ${theme.textMuted}`}>
                        Board Variant
                      </label>
                      <div className="grid grid-cols-3 gap-1.5 text-xs font-bold">
                        {([
                          ['6mens', '6 Men (Fast)'],
                          ['9mens', '9 Men'],
                          ['12mens', '12 Men +Diag'],
                        ] as [NavakankariVariant, string][]).map(([v, label]) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => setNavaVariant(v)}
                            className={`rounded-xl border py-1.5 ${navaVariant === v ? theme.accent : theme.cardBorder}`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                    {playMode === 'bot' && (
                      <div>
                        <label className={`mb-1 block text-[11px] font-bold uppercase ${theme.textMuted}`}>
                          Your Side
                        </label>
                        <div className="grid grid-cols-2 gap-1.5 text-xs font-bold">
                          {(['p1', 'p2'] as const).map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => setNavaHumanSide(s)}
                              className={`rounded-xl border py-1.5 ${navaHumanSide === s ? theme.accent : theme.cardBorder}`}
                            >
                              {s === 'p1' ? 'First Mover (P1)' : 'Second (P2)'}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>Flying Rule (at 3 stones)</span>
                      <button
                        type="button"
                        onClick={() => setNavaFlying((v) => !v)}
                        className={`rounded-xl border px-3 py-1 ${navaFlying ? theme.accent : theme.cardBorder}`}
                      >
                        {navaFlying ? 'ON' : 'OFF'}
                      </button>
                    </div>
                  </div>
                )}

                {activeGame === 'bagh_bakri' && (
                  <div className="space-y-3 border-t pt-3" style={{ borderColor: 'rgba(128,128,128,0.2)' }}>
                    <div>
                      <label className={`mb-1 block text-[11px] font-bold uppercase ${theme.textMuted}`}>
                        Board Size
                      </label>
                      <div className="grid grid-cols-2 gap-1.5 text-xs font-bold">
                        <button
                          type="button"
                          onClick={() => setBaghVariant('standard')}
                          className={`rounded-xl border py-1.5 ${baghVariant === 'standard' ? theme.accent : theme.cardBorder}`}
                        >
                          Standard (3T / 15G)
                        </button>
                        <button
                          type="button"
                          onClick={() => setBaghVariant('mini')}
                          className={`rounded-xl border py-1.5 ${baghVariant === 'mini' ? theme.accent : theme.cardBorder}`}
                        >
                          Mini Fast (2T / 8G)
                        </button>
                      </div>
                    </div>
                    {playMode === 'bot' && (
                      <div>
                        <label className={`mb-1 block text-[11px] font-bold uppercase ${theme.textMuted}`}>
                          Your Side
                        </label>
                        <div className="grid grid-cols-3 gap-1.5 text-xs font-bold">
                          {(['goat', 'tiger'] as BaghBakriSide[]).map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => setBaghHumanSide(s)}
                              className={`rounded-xl border py-1.5 capitalize ${
                                baghHumanSide === s ? theme.accent : theme.cardBorder
                              }`}
                            >
                              {s}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => setBaghHumanSide(Math.random() < 0.5 ? 'goat' : 'tiger')}
                            className={`rounded-xl border py-1.5 ${theme.cardBorder}`}
                          >
                            Random
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {activeGame === 'pallanguzhi' && (
                  <div className="space-y-2.5 border-t pt-3 text-xs font-bold" style={{ borderColor: 'rgba(128,128,128,0.2)' }}>
                    <div className="flex items-center justify-between">
                      <span>Pits</span>
                      <div className="flex gap-1.5">
                        {([5, 7] as const).map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setPallaPits(n)}
                            className={`rounded-lg border px-2.5 py-1 ${pallaPits === n ? theme.accent : theme.cardBorder}`}
                          >
                            2×{n}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Seeds / Pit</span>
                      <div className="flex gap-1.5">
                        {([4, 5, 6] as const).map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setPallaSeeds(s)}
                            className={`rounded-lg border px-2.5 py-1 ${pallaSeeds === s ? theme.accent : theme.cardBorder}`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Direction</span>
                      <div className="flex gap-1.5">
                        {(['ccw', 'cw'] as PallanguzhiDirection[]).map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setPallaDir(d)}
                            className={`rounded-lg border px-2.5 py-1 uppercase ${pallaDir === d ? theme.accent : theme.cardBorder}`}
                          >
                            {d}
                          </button>
                        ))}
                      </div>
                    </div>
                    {playMode === 'bot' && (
                      <div className="flex items-center justify-between">
                        <span>Your Row</span>
                        <div className="flex gap-1.5">
                          {(['p1', 'p2'] as const).map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => setPallaHumanSide(s)}
                              className={`rounded-lg border px-2.5 py-1 ${pallaHumanSide === s ? theme.accent : theme.cardBorder}`}
                            >
                              {s === 'p1' ? 'Bottom (P1)' : 'Top (P2)'}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {activeGame === 'chess' && (
                  <div className="space-y-3 border-t pt-3" style={{ borderColor: 'rgba(128,128,128,0.2)' }}>
                    <div>
                      <label className={`mb-1 block text-[11px] font-bold uppercase ${theme.textMuted}`}>
                        Time Control
                      </label>
                      <div className="grid grid-cols-3 gap-1.5 text-[11px] font-bold">
                        {([
                          ['bullet_1m', 'Bullet 1m'],
                          ['blitz_3m', 'Blitz 3m'],
                          ['blitz_5m', 'Blitz 5m'],
                          ['rapid_10m', 'Rapid 10m'],
                          ['untimed', 'Untimed'],
                        ] as [TimeControlKey, string][]).map(([k, label]) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setChessTimeControl(k)}
                            className={`rounded-xl border py-1.5 ${chessTimeControl === k ? theme.accent : theme.cardBorder}`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                    {playMode === 'bot' && (
                      <div>
                        <label className={`mb-1 block text-[11px] font-bold uppercase ${theme.textMuted}`}>
                          Your Color
                        </label>
                        <div className="grid grid-cols-3 gap-1.5 text-xs font-bold">
                          <button
                            type="button"
                            onClick={() => setChessHumanSide('w')}
                            className={`rounded-xl border py-1.5 ${chessHumanSide === 'w' ? theme.accent : theme.cardBorder}`}
                          >
                            White
                          </button>
                          <button
                            type="button"
                            onClick={() => setChessHumanSide('b')}
                            className={`rounded-xl border py-1.5 ${chessHumanSide === 'b' ? theme.accent : theme.cardBorder}`}
                          >
                            Black
                          </button>
                          <button
                            type="button"
                            onClick={() => setChessHumanSide(Math.random() < 0.5 ? 'w' : 'b')}
                            className={`rounded-xl border py-1.5 ${theme.cardBorder}`}
                          >
                            Random
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {activeGame === 'chaturanga_4p' && (
                  <div className="space-y-3 border-t pt-3" style={{ borderColor: 'rgba(128,128,128,0.2)' }}>
                    <div>
                      <label className={`mb-1 block text-[11px] font-bold uppercase ${theme.textMuted}`}>
                        Alliance Mode
                      </label>
                      <div className="grid grid-cols-2 gap-1.5 text-xs font-bold">
                        <button
                          type="button"
                          onClick={() => setChaturangaMode('4p_ffa')}
                          className={`rounded-xl border py-1.5 ${chaturangaMode === '4p_ffa' ? theme.accent : theme.cardBorder}`}
                        >
                          4P Free-for-All
                        </button>
                        <button
                          type="button"
                          onClick={() => setChaturangaMode('4p_2v2')}
                          className={`rounded-xl border py-1.5 ${chaturangaMode === '4p_2v2' ? theme.accent : theme.cardBorder}`}
                        >
                          2v2 Allies (R+Y vs G+B)
                        </button>
                      </div>
                    </div>
                    {playMode === 'bot' && (
                      <div>
                        <label className={`mb-1 block text-[11px] font-bold uppercase ${theme.textMuted}`}>
                          Your Army
                        </label>
                        <div className="grid grid-cols-4 gap-1.5 text-xs font-bold capitalize">
                          {(['red', 'green', 'yellow', 'blue'] as const).map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() => setChaturangaHumanSide(c)}
                              className={`rounded-xl border py-1.5 capitalize ${
                                chaturangaHumanSide === c ? theme.accent : theme.cardBorder
                              }`}
                            >
                              {c}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Online / Private Room Panel */}
                {playMode === 'online' && (
                  <div className={`space-y-2.5 rounded-xl border p-3 text-xs ${theme.cardBorder}`}>
                    <div className="flex items-center justify-between font-bold">
                      <span className="flex items-center gap-1.5">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            socket.connected ? 'bg-emerald-500' : 'bg-amber-500'
                          }`}
                        />
                        {socket.connected ? 'Arena Live' : 'Offline'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setOnlineRanked((r) => !r)}
                        className={`rounded-lg border px-2.5 py-1 ${onlineRanked ? theme.accent : theme.cardBorder}`}
                      >
                        {onlineRanked ? 'Ranked (Elo)' : 'Casual'}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => socket.createPrivateRoom(getActiveConfig(), stats.mindScore)}
                        className={`rounded-xl py-2 font-bold ${theme.accent}`}
                      >
                        Create Room
                      </button>
                      <button
                        type="button"
                        disabled={socket.searching}
                        onClick={() => socket.findOnlineMatch(onlineRanked, getActiveConfig(), stats.mindScore)}
                        className={`rounded-xl border py-2 font-bold ${theme.cardBorder}`}
                      >
                        {socket.searching ? 'Searching…' : 'Quick Match'}
                      </button>
                    </div>

                    {socket.roomCode && (
                      <div className="rounded-lg bg-emerald-500/15 p-2 text-center font-mono text-sm font-extrabold">
                        Room: {socket.roomCode} {socket.mySide ? `(${socket.mySide.toUpperCase()})` : ''}
                        <div className="mt-1 text-[11px] font-sans font-normal opacity-85">
                          Players: {socket.players.map((p) => p.username).join(', ')}
                        </div>
                      </div>
                    )}

                    {socket.statusMessage && (
                      <div className={`text-[11px] font-semibold ${theme.textMuted}`}>
                        {socket.statusMessage}
                      </div>
                    )}

                    <div className="flex gap-1.5">
                      <input
                        value={roomCodeInput}
                        onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                        placeholder="ENTER CODE"
                        className={`w-full rounded-xl border bg-transparent px-2.5 py-1.5 font-mono text-xs uppercase ${theme.cardBorder}`}
                      />
                      <button
                        type="button"
                        onClick={() => roomCodeInput && socket.joinPrivateRoom(roomCodeInput, stats.mindScore)}
                        className={`rounded-xl border px-3 py-1.5 font-bold ${theme.cardBorder}`}
                      >
                        Join
                      </button>
                    </div>
                  </div>
                )}

                {/* Live Board & Audio Settings */}
                <div className="space-y-2.5 border-t pt-3" style={{ borderColor: 'rgba(128,128,128,0.2)' }}>
                  <label className={`block text-[11px] font-bold uppercase tracking-wider ${theme.textMuted}`}>
                    Board &amp; UI Settings (Live)
                  </label>
                  <div className="grid grid-cols-2 gap-2 text-xs font-bold sm:grid-cols-4">
                    <button
                      type="button"
                      onClick={() => setView3d((v) => !v)}
                      className={`rounded-xl border py-2 ${view3d ? theme.accent : theme.cardBorder}`}
                    >
                      3D: {view3d ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowHints((v) => !v)}
                      className={`rounded-xl border py-2 ${showHints ? theme.accent : theme.cardBorder}`}
                    >
                      Hints: {showHints ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSoundOn((v) => !v)}
                      className={`rounded-xl border py-2 ${soundOn ? theme.accent : theme.cardBorder}`}
                    >
                      Sound: {soundOn ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setHapticsOn((v) => !v)}
                      className={`rounded-xl border py-2 ${hapticsOn ? theme.accent : theme.cardBorder}`}
                    >
                      Haptics: {hapticsOn ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Modal Footer CTA */}
              <div className="flex flex-wrap items-center justify-end gap-2 border-t px-5 py-3.5" style={{ borderColor: 'rgba(128,128,128,0.2)' }}>
                {screenMode === 'play' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        resetActiveMatch(false);
                        setSetupModalOpen(false);
                      }}
                      className={`rounded-xl border px-4 py-2 text-xs font-extrabold ${theme.cardBorder}`}
                    >
                      Apply &amp; Restart Match
                    </button>
                    <button
                      type="button"
                      onClick={() => setSetupModalOpen(false)}
                      className={`flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-extrabold shadow-sm ${theme.accent}`}
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>Resume Match</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setSetupModalOpen(false)}
                      className={`rounded-xl border px-4 py-2 text-xs font-bold ${theme.cardBorder}`}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!(playMode === 'online' && socket.roomCode)) {
                          resetActiveMatch(false);
                        }
                        setSetupModalOpen(false);
                        setScreenMode('play');
                      }}
                      className={`flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-extrabold shadow-md ${theme.accent}`}
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>Start Match (Full Mode) →</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <UserQueryModal
        open={queryModalOpen}
        onClose={() => setQueryModalOpen(false)}
        appSource="desi_brain"
      />
    </div>
  );
}
