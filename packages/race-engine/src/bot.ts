import {
  type BotDifficulty,
  type LegalMove,
  type LudoConfig,
  type AshtaConfig,
  type UnifiedGameState,
} from './types.js';
import { getLudoGeometry, getLudoOuterIndex } from './ludo.js';
import { coordKey, getAshtaGeometry } from './ashta.js';

export function chooseBotMove(
  state: UnifiedGameState,
  difficulty: BotDifficulty,
  rng: () => number = Math.random,
): LegalMove | null {
  const moves = state.legalMoves;
  if (moves.length === 0) return null;
  if (moves.length === 1 || difficulty === 'easy') {
    return moves[Math.floor(rng() * moves.length)];
  }

  let bestMove = moves[0];
  let bestScore = -Infinity;

  for (const move of moves) {
    const score = scoreMove(state, move, difficulty);
    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }

  return bestMove;
}

function scoreMove(state: UnifiedGameState, move: LegalMove, difficulty: BotDifficulty): number {
  let score = 0;

  if (move.willFinish) score += 120;
  if (move.willCapture) score += difficulty === 'hard' ? 110 : 85;
  if (move.specialEvent === 'enter_board') score += 55;
  if (move.specialEvent === 'ladder') score += 80;
  if (move.specialEvent === 'snake') score -= 90;
  if (move.specialEvent === 'home_stretch') score += 60;

  // Prefer advancing the furthest active token slightly
  score += move.toProgress * 0.5;

  if (difficulty === 'hard') {
    if (state.gameKey === 'ludo') {
      const cfg = state.config as LudoConfig;
      const geom = getLudoGeometry(cfg.playerCount, cfg.safeZonesEnabled);
      const player = state.players[state.currentTurnIndex];
      const arm = geom.seatArmMap[player.seatIndex];
      const destOuter = getLudoOuterIndex(arm, move.toProgress, geom);
      if (destOuter !== null && geom.safeOuterIndices.has(destOuter)) {
        score += 45;
      }
    } else if (state.gameKey === 'ashta') {
      const cfg = state.config as AshtaConfig;
      const geom = getAshtaGeometry(cfg.boardSize);
      const player = state.players[state.currentTurnIndex];
      const destCoord = geom.pathsBySeat[player.seatIndex][move.toProgress];
      if (destCoord && geom.safeKeys.has(coordKey(destCoord))) {
        score += 45;
      }
    }
  }

  return score;
}
