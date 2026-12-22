import test from 'node:test';
import assert from 'node:assert/strict';
import { gaa, goalieOfRecord, normalizeTime, aggEvents, totals, selTotals, pct } from '../src/utils/stats';
import { svColor } from '../src/utils/colors';
import { qualityStats, shotCell, SAVE_W, GOAL_W } from '../src/utils/quality';
import type { Game } from '../src/types';

// Заглушки браузерного окружения нужны до импорта store: zustand persist
// читает localStorage при создании стора.
const mem: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => (k in mem ? mem[k] : null),
  setItem: (k: string, v: string) => { mem[k] = String(v); },
  removeItem: (k: string) => { delete mem[k]; },
};
(globalThis as any).window = { dispatchEvent: () => true };

const ev = (ts: number, z: number, t: 'save' | 'goal', g: string, p = '1') => ({ ts, z, t, g, p });
const mkGame = (p: Partial<Game> = {}): Game => ({
  id: 'g1', date: '2026-10-01', opponent: 'OPP', goalieId: 'p1', period: '1',
  toi: {}, result: null, events: [], ...p,
});

// ── utils/stats ──────────────────────────────────────────

test('gaa: без минут «—», с минутами 60*G/TOI', () => {
  assert.equal(gaa(3, 0), '—');
  assert.equal(gaa(3, 60), '3.00');
  assert.equal(gaa(1, 20), '3.00');
});

test('goalieOfRecord: больше минут → назначенный вратарь → единственный с событиями', () => {
  assert.equal(goalieOfRecord(mkGame({ goalieId: 'p1', toi: { p1: 20, p2: 40 }, events: [ev(1, 1, 'save', 'p1'), ev(2, 1, 'save', 'p2')] })), 'p2');
  assert.equal(goalieOfRecord(mkGame({ goalieId: 'p1', toi: {}, events: [ev(1, 1, 'save', 'p1'), ev(2, 1, 'save', 'p2')] })), 'p1');
  assert.equal(goalieOfRecord(mkGame({ goalieId: '', toi: {}, events: [ev(1, 1, 'save', 'p2')] })), 'p2');
  assert.equal(goalieOfRecord(mkGame({ goalieId: '', toi: {}, events: [] })), null);
});

test('normalizeTime: mm:ss и mm.ss, отсекает мусор', () => {
  assert.equal(normalizeTime('5:30'), '05:30');
  assert.equal(normalizeTime('05.30'), '05:30');
  assert.equal(normalizeTime('12'), null);
  assert.equal(normalizeTime('21:00'), null);
  assert.equal(normalizeTime('10:60'), null);
  assert.equal(normalizeTime(''), null);
});

test('aggEvents / totals / selTotals / pct', () => {
  const m = aggEvents([ev(1, 1, 'save', 'p1'), ev(2, 1, 'goal', 'p1'), ev(3, 8, 'save', 'p1')]);
  assert.deepEqual(totals(m), { s: 3, g: 1 });
  assert.deepEqual(selTotals(m), { s: 2, g: 1 }); // зона 1 — опасная, зона 8 — нет
  assert.equal(pct(3, 4), '75.0%');
  assert.equal(pct(0, 0), '—');
});

test('svColor: границы 7 ступеней', () => {
  assert.equal(svColor(95), '#4ade80');
  assert.equal(svColor(80), '#f87171');
  assert.equal(svColor(79), '#ef4444');
});

// ── quality (методика весов из xlsx «Оценка вратаря») ─────

test('quality: вес сейва + вес гола = 2.00 во всех 36 клетках', () => {
  for (let z = 0; z < 4; z++) {
    for (let t = 0; t < 9; t++) {
      assert.ok(Math.abs(SAVE_W[z][t] + GOAL_W[z][t] - 2) < 1e-9, `z${z + 1} t${t}: ${SAVE_W[z][t]}+${GOAL_W[z][t]}`);
    }
  }
});

test('quality: сейв в пятаке через экран = 1.6, гол = 0.4 → индекс 0.80', () => {
  const e1 = { ts: 1, z: 6, t: 'save', g: 'p1', p: '1', play: ['Screen'] };
  const e2 = { ts: 2, z: 6, t: 'goal', g: 'p1', p: '1', play: ['Screen'] };
  const q = qualityStats([e1 as any, e2 as any]);
  assert.equal(q.svIndex, 1.6);
  assert.equal(q.goalIndex, 0.4);
  assert.equal(q.totalIndex, 2);
  assert.ok(q.quality !== null && Math.abs(q.quality - 0.8) < 1e-9);
});

test('quality: зона 10 вне схемы, неописанный play → тип «обычный бросок»', () => {
  const e1 = { ts: 1, z: 10, t: 'save', g: 'p1', p: '1' };
  const q = qualityStats([e1 as any]);
  assert.equal(q.shots, 0);
  assert.equal(q.excluded, 1);
  assert.equal(q.quality, null);
  const e2 = { ts: 2, z: 1, t: 'save', g: 'p1', p: '1', play: ['Something New'] };
  assert.equal(shotCell(e2 as any)?.[1], 0); // → тип 0
  assert.equal(qualityStats([e2 as any]).svIndex, 0.1); // зона 3 (фланги) × обычный = 0.1
});

// ── store ────────────────────────────────────────────────

const baseState = (games: Game[]) => ({
  goalies: [{ id: 'p1', name: 'A' }, { id: 'p2', name: 'B' }],
  teams: [{ id: 't1', name: 'T' }],
  seasons: [{ id: 's1', name: '2026/27', teamId: 't1' }, { id: 's2', name: '2025/26', teamId: 't1' }],
  games,
  activeSeasonId: 's1', activeId: games[0]?.id || null, lastGoalieId: 'p1',
  mirror: false, locked: true, media: {}, autoDiskSync: false,
}) as any;

test('store: mergeData отсекает точный дубль, но сохраняет второй матч того же дня', async () => {
  const { useStore } = await import('../src/store/index');
  const g1 = mkGame({ id: 'g1', date: '2026-10-01', opponent: 'CSKA', seasonId: 's1', events: [ev(1, 1, 'save', 'p1')], result: { gf: 3, ga: 2, dec: 'REG' } });
  useStore.getState().reset();
  useStore.getState().importData(baseState([g1]));

  const dup = mkGame({ id: 'x1', date: '2026-10-01', opponent: 'CSKA', seasonId: 's1', events: [ev(1, 1, 'save', 'p1')], result: { gf: 3, ga: 2, dec: 'REG' } });
  const second = mkGame({ id: 'x2', date: '2026-10-01', opponent: 'CSKA', seasonId: 's1', events: [ev(1, 1, 'save', 'p1'), ev(2, 1, 'goal', 'p1')], result: { gf: 5, ga: 4, dec: 'OT' } });
  const res = useStore.getState().mergeData({ ...baseState([dup, second]), goalies: [{ id: 'p1', name: 'A' }] });
  assert.equal(res.added, 1);
  assert.equal(useStore.getState().games.length, 2);
});

test('store: addGoalie не перевешивает существующие игры; new game берёт lastGoalieId', async () => {
  const { useStore } = await import('../src/store/index');
  useStore.getState().reset();
  useStore.getState().importData(baseState([mkGame({ id: 'g1', goalieId: 'p1', seasonId: 's1' })]));
  useStore.getState().addGoalie('C');
  const st = useStore.getState();
  assert.equal(st.games[0].goalieId, 'p1');
  assert.equal(st.lastGoalieId, st.goalies[st.goalies.length - 1].id);
  st.addGame('2026-10-05', 'SKA');
  assert.equal(useStore.getState().games[1].goalieId, st.lastGoalieId);
});

test('store: deleteGoalie переносит события и игры на другого вратаря', async () => {
  const { useStore } = await import('../src/store/index');
  useStore.getState().reset();
  useStore.getState().importData(baseState([mkGame({ id: 'g1', goalieId: 'p1', seasonId: 's1', events: [ev(1, 1, 'save', 'p1')] })]));
  useStore.getState().deleteGoalie('p1');
  const st = useStore.getState();
  assert.equal(st.goalies.length, 1);
  assert.equal(st.games[0].goalieId, 'p2');
  assert.equal(st.games[0].events[0].g, 'p2');
});

test('store: setActiveSeason открывает последнюю игру этого сезона', async () => {
  const { useStore } = await import('../src/store/index');
  useStore.getState().reset();
  useStore.getState().importData(baseState([
    mkGame({ id: 'a1', seasonId: 's1' }),
    mkGame({ id: 'b1', seasonId: 's2' }),
    mkGame({ id: 'b2', seasonId: 's2' }),
  ]));
  useStore.getState().setActiveSeason('s2');
  assert.equal(useStore.getState().activeId, 'b2');
});
