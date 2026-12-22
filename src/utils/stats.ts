import type { Event, Game } from '../types';
import { ZONES } from '../types';

export interface ZoneStats { s: number; g: number; }
export type StatsMap = Record<number, ZoneStats>;

export function aggEvents(events: Event[]): StatsMap {
  const m: StatsMap = {};
  for (const e of events) {
    if (!m[e.z]) m[e.z] = { s: 0, g: 0 };
    m[e.z].s++;
    if (e.t === 'goal') m[e.z].g++;
  }
  return m;
}

export function totals(m: StatsMap) {
  let s = 0, g = 0;
  for (const k in m) { s += m[k].s; g += m[k].g; }
  return { s, g };
}

export function selTotals(m: StatsMap) {
  let s = 0, g = 0;
  for (const k in m) {
    const z = ZONES.find(z => z.id === +k);
    if (z?.tier === 'sel') { s += m[k].s; g += m[k].g; }
  }
  return { s, g };
}

export function pct(a: number, b: number) {
  return b > 0 ? (100 * a / b).toFixed(1) + '%' : '—';
}

// GAA = 60 × голы / минуты. Без введённых минут показать нечего — «—»,
// а не «голы за игру» под видом GAA.
export function gaa(goals: number, toi: number) {
  if (toi > 0) return (goals * 60 / toi).toFixed(2);
  return '—';
}

// Вратарь, которому записывается решение (W/L/T) в матче:
// 1) больше всех минут по TOI; 2) иначе — назначенный вратарь игры;
// 3) иначе — единственный, у кого в игре есть события.
// Нужен, чтобы в матче с двумя вратарями победа не засчитывалась обоим.
export function goalieOfRecord(game: Game): string | null {
  const toi = Object.entries(game.toi || {}).filter(([, v]) => +v > 0);
  if (toi.length) {
    toi.sort((a, b) => +b[1] - +a[1]);
    return toi[0][0];
  }
  if (game.goalieId) return game.goalieId;
  const ids = new Set(game.events.map(e => e.g).filter(Boolean));
  return ids.size === 1 ? [...ids][0] : null;
}

export function fmtDate(s: string) {
  if (!s) return '—';
  const p = s.split('-');
  return p.length === 3 ? `${p[2]}.${p[1]}.${p[0]}` : s;
}

export function normalizeTime(s: string | null | undefined): string | null {
  if (!s) return null;
  const m = String(s).trim().match(/^(\d{1,2})[:.]?(\d{2})$/);
  if (!m) return null;
  const mm = +m[1], ss = +m[2];
  if (mm > 20 || ss > 59) return null;
  return `${String(mm).padStart(2,'0')}:${String(ss).padStart(2,'0')}`;
}

export function zoneName(id: number) {
  return ZONES.find(z => z.id === id)?.name || `Zone ${id}`;
}

// Короткие имена зон для таблиц (полное — в tooltip)
const ZONE_SHORT: Record<number, string> = {
  1: 'Left flank (far)', 2: 'Point (center)', 3: 'Slot', 4: 'Right flank (far)',
  5: 'Left angle', 6: 'Crease / slot', 7: 'Right angle', 8: 'Middle', 9: 'Far', 10: 'Behind net',
};
export const zoneNameShort = (id: number) => ZONE_SHORT[id] || `Zone ${id}`;
