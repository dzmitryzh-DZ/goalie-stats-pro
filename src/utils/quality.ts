// Методика оценки качества игры вратаря (адаптация шведской методики из
// тетради «Оценка вратаря», файл 2024_RU_v6.xlsx).
//
// Каждый бросок описывается парой (зона 1–4) × (тип броска 1–9).
// Для каждой пары заданы два веса: вес сейва и вес пропущенного гола,
// причём в каждой клетке сейв + гол = 2.00. Индекс сейвов = Σ(число × вес),
// итоговый индекс = индекс сейвов ÷ общий индекс (от 0 до 1, ближе к 1 — лучше).
// Это «SV% с учётом сложности бросков»: трудный сейв ценится высоко,
// а «нестыдный» гол (в пятаке, через экран) весит мало.

import type { Event } from '../types';

// ── Зоны методики (1–4) ─────────────────────────────────
export const ZONE4_NAMES = [
  'Пятак, ближний слот',
  '«Домик», слот',
  'Фланги, углы',
  'Дальние',
] as const;

// ── 9 типов броска ──────────────────────────────────────
export const SHOT_TYPES = [
  'Обычный бросок',
  'После перемещения шайбы',
  'После передачи',
  'После поперечной передачи',
  'В одно касание (с ходу)',
  'Через экран',
  'Добивание',
  'Подправленный',
  'Выход один на один',
] as const;

// ── Маппинг зон GSP (1–10) → зоны методики (1–4) ─────────
// null — зона вне схемы методики (10 «из-за ворот» в ней не размечается):
// такие броски в индексе не учитываются.
export const ZONE4_MAP: Record<number, number | null> = {
  1: 3, // Left flank far       → фланги/углы
  2: 3, // Point center far     → фланги/углы
  3: 2, // Slot between circles → «Домик», слот
  4: 3, // Right flank far      → фланги/углы
  5: 3, // Left angle near      → фланги/углы
  6: 1, // Crease / slot at net → пятак
  7: 3, // Right angle near     → фланги/углы
  8: 4, // Middle zone          → дальние
  9: 4, // Far zone             → дальние
  10: null, // Behind the net — вне схемы методики
};

// ── Маппинг play GSP → тип броска (индекс 0–8) ───────────
// Отсутствующие в методике типы развития атаки считаются «обычным броском».
export const PLAY_TO_TYPE: Record<string, number> = {
  'Clear Shots': 0,
  Entry: 1,
  'Net Drive': 1,
  Turnover: 0,
  'X-Cross Pass': 3,
  'X-Cross Low': 3,
  'Below Goal Line': 0,
  'Low-High': 0,
  Rebound: 6,
  Breakaway: 8,
  '2-1 / 3-2': 2,
  Screen: 5,
  'One Timer': 4,
  'Tip / Deflection': 7,
};

// ── Веса (лист «Веса», версия v6) ────────────────────────
// [zone1..4][type0..8]
export const SAVE_W: number[][] = [
  [1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9],
  [1.0, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.6, 1.8],
  [0.1, 0.4, 0.3, 0.9, 0.6, 1.0, 0.9, 1.0, 0.8],
  [0.2, 0.7, 0.2, 1.0, 0.7, 1.2, 1.0, 1.0, 0.9],
];

export const GOAL_W: number[][] = [
  [0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.1],
  [1.0, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.4, 0.2],
  [1.9, 1.6, 1.7, 1.1, 1.4, 1.0, 1.1, 1.0, 1.2],
  [1.8, 1.3, 1.8, 1.0, 1.3, 0.8, 1.0, 1.0, 1.1],
];

// Клетка методики для события: [зона 1-4, тип 0-8] или null
export function shotCell(e: Event): [number, number] | null {
  const z = ZONE4_MAP[e.z];
  if (!z) return null;
  const plays = e.play || [];
  const t = plays.length ? PLAY_TO_TYPE[plays[0]] ?? 0 : 0;
  return [z, t];
}

export interface QualityStats {
  svIndex: number;
  goalIndex: number;
  totalIndex: number;
  /** 0–1; null, если в клетки методики не попало ни одного броска */
  quality: number | null;
  /** броски, попавшие в клетки методики */
  shots: number;
  saves: number;
  goals: number;
  /** броски вне схемы (зона 10) — в индексе не учитываются */
  excluded: number;
}

export function qualityStats(events: Event[]): QualityStats {
  let svIndex = 0, goalIndex = 0, saves = 0, goals = 0, excluded = 0;
  for (const e of events) {
    const cell = shotCell(e);
    if (!cell) { excluded++; continue; }
    const [z, t] = cell;
    if (e.t === 'goal') {
      goals++;
      goalIndex += GOAL_W[z - 1][t];
    } else {
      saves++;
      svIndex += SAVE_W[z - 1][t];
    }
  }
  const totalIndex = svIndex + goalIndex;
  return {
    svIndex: round2(svIndex),
    goalIndex: round2(goalIndex),
    totalIndex: round2(totalIndex),
    quality: totalIndex > 0 ? svIndex / totalIndex : null,
    shots: saves + goals,
    saves,
    goals,
    excluded,
  };
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Короткое описание весового вклада события (для tooltip/отладки) */
export function describeCell(e: Event): string | null {
  const cell = shotCell(e);
  if (!cell) return null;
  const [z, t] = cell;
  const w = e.t === 'goal' ? GOAL_W[z - 1][t] : SAVE_W[z - 1][t];
  return `Зона ${z} (${ZONE4_NAMES[z - 1]}) · ${SHOT_TYPES[t]} · вес ${w}`;
}
