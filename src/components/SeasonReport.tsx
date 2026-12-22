import React from 'react';
import { ZONES, STR_GRP_NAMES } from '../types';
import type { Game } from '../types';
import { aggEvents, totals, pct, fmtDate, gaa } from '../utils/stats';
import { svColor } from '../utils/colors';

// Печатный отчёт вкладки Season: на экране скрыт (.print-report → hidden),
// виден только в @media print при body.report-mode.
// Вынесен из PeriodPage, чтобы страница не разрасталась до 900 строк.

export interface ReportGoalie { id: string; name: string; s: number; g: number; ng: number; gaa: string; idx?: number | null; }
export interface ReportPeriod { period: string; s: number; g: number; }
export interface ReportRecord { w: number; l: number; t: number; hasResults: boolean; }

export interface SeasonReportProps {
  seasonName?: string;
  teamName?: string | null;
  teamLogo?: string | null;
  dateFrom: string;
  dateTo: string;
  gamesCount: number;
  goaliesLabel: string | null;
  svVal: number | null;
  dsvVal: number | null;
  quality: number | null;
  tt: { s: number; g: number };
  statsByZone: Record<number, { s: number; g: number }>;
  rec: ReportRecord;
  goalieStats: ReportGoalie[];
  periodStats: ReportPeriod[];
  statGames: Game[];
  isGoalieSelected: (id: string) => boolean;
  hasGoalEvents: boolean;
  strByGrp: Record<string, number>;
  tgtBreakdown: { name: string; count: number }[];
  playBreakdown: { name: string; count: number }[];
}

export default function SeasonReport(props: SeasonReportProps) {
  const {
    seasonName, teamName, teamLogo, dateFrom, dateTo, gamesCount, goaliesLabel,
    svVal, dsvVal, quality, tt, statsByZone, rec, goalieStats, periodStats, statGames,
    isGoalieSelected, hasGoalEvents, strByGrp, tgtBreakdown, playBreakdown,
  } = props;

  return (
    <div className="print-report hidden space-y-5 text-[11px] leading-snug text-black">
      {/* Шапка */}
      <div className="flex items-center gap-3 pb-3 border-b-2 border-black">
        {teamLogo && <img src={teamLogo} alt="" className="w-10 h-10 object-contain" />}
        <div>
          <div className="text-xl font-black tracking-tight">GOALIE STATS PRO — SEASON REPORT</div>
          <div className="text-[10px] text-neutral-600 mt-0.5">
            Season: {seasonName || '—'}{teamName ? ` · Team: ${teamName}` : ''} · Period: {dateFrom || 'start'} — {dateTo || 'now'} · {gamesCount} game(s){goaliesLabel ? ` · Goalies: ${goaliesLabel}` : ''} · Generated {new Date().toLocaleDateString('ru-RU')}
          </div>
        </div>
        <div className="flex-1" />
        <div className="text-right">
          <div className="text-2xl font-black tabular-nums" style={{ color: svVal !== null ? svColor(svVal) : undefined }}>{svVal !== null ? svVal.toFixed(1) + '%' : '—'}</div>
          <div className="text-[9px] uppercase tracking-widest text-neutral-600">Season SV%</div>
        </div>
      </div>

      {/* Сводка */}
      <div className="pb-avoid">
        <div className="text-[9px] uppercase tracking-widest text-neutral-600 mb-1.5 font-semibold">Summary</div>
        <table className="w-full border-collapse">
          <tbody>
            <tr className="border-y border-neutral-400">
              {[
                ['Games', gamesCount, undefined], ['Shots', tt.s, undefined], ['Saves', tt.s - tt.g, undefined],
                ['GA', tt.g, tt.g ? '#f87171' : undefined],
                ['Danger SV%', dsvVal !== null ? dsvVal.toFixed(1) + '%' : '—', dsvVal !== null ? svColor(dsvVal) : undefined],
                ['Index (exp)', quality !== null ? quality.toFixed(2) : '—', quality !== null ? svColor(quality * 100) : undefined],
                ['Record', rec.hasResults ? `${rec.w}–${rec.l}${rec.t ? `–${rec.t}` : ''}` : '—', undefined],
              ].map(([l, v, c], i) => (
                <td key={l as string} className={`py-1.5 ${i ? 'border-l border-neutral-300 pl-3' : ''}`}>
                  <div className="text-base font-black tabular-nums" style={{ color: (c as string) || undefined }}>{v}</div>
                  <div className="text-[8px] uppercase tracking-widest text-neutral-600">{l}</div>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Зоны */}
      <div className="pb-avoid">
        <div className="text-[9px] uppercase tracking-widest text-neutral-600 mb-1.5 font-semibold">Shots by zone</div>
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-black text-left">
              {['Zone', 'Shots', 'GA', 'Saves', 'SV%', 'Conv%'].map((h, i) => (
                <th key={h} className={`py-1 text-[9px] uppercase tracking-widest text-neutral-600 ${i ? 'text-right' : ''}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ZONES.map(z => {
              const c = statsByZone[z.id] || { s: 0, g: 0 };
              const sv = c.s > 0 ? 100 * (c.s - c.g) / c.s : null;
              return (
                <tr key={z.id} className={`border-b border-neutral-300 ${z.tier === 'tot' ? 'text-neutral-500' : ''}`}>
                  <td className="py-1 pr-2">{z.id}. {z.name}</td>
                  <td className="py-1 text-right tabular-nums">{c.s}</td>
                  <td className="py-1 text-right tabular-nums font-bold" style={{ color: c.g ? '#f87171' : undefined }}>{c.g || '—'}</td>
                  <td className="py-1 text-right tabular-nums">{c.s - c.g}</td>
                  <td className="py-1 text-right tabular-nums font-bold" style={{ color: sv !== null ? svColor(sv) : undefined }}>{pct(c.s - c.g, c.s)}</td>
                  <td className="py-1 text-right tabular-nums">{pct(c.g, c.s)}</td>
                </tr>
              );
            })}
            <tr className="border-t-2 border-black font-bold">
              <td className="py-1">TOTAL</td>
              <td className="py-1 text-right tabular-nums">{tt.s}</td>
              <td className="py-1 text-right tabular-nums" style={{ color: tt.g ? '#f87171' : undefined }}>{tt.g}</td>
              <td className="py-1 text-right tabular-nums">{tt.s - tt.g}</td>
              <td className="py-1 text-right tabular-nums" style={{ color: svVal !== null ? svColor(svVal) : undefined }}>{pct(tt.s - tt.g, tt.s)}</td>
              <td className="py-1 text-right tabular-nums">{pct(tt.g, tt.s)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Вратари и периоды — две колонки */}
      <div className="grid grid-cols-2 gap-5 pb-avoid">
        <div>
          <div className="text-[9px] uppercase tracking-widest text-neutral-600 mb-1.5 font-semibold">By goalie</div>
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-black text-left">
                {['Goalie', 'G', 'Sh', 'GA', 'SV%', 'GAA', 'Idx (exp)'].map((h, i) => (
                  <th key={h} className={`py-1 text-[9px] uppercase tracking-widest text-neutral-600 ${i ? 'text-right' : ''}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {goalieStats.filter(p => p.s > 0).map(p => {
                const gsv = p.s > 0 ? 100 * (p.s - p.g) / p.s : null;
                return (
                  <tr key={p.id} className="border-b border-neutral-300">
                    <td className="py-1 pr-2 font-semibold">{p.name}</td>
                    <td className="py-1 text-right tabular-nums">{p.ng}</td>
                    <td className="py-1 text-right tabular-nums">{p.s}</td>
                    <td className="py-1 text-right tabular-nums font-bold" style={{ color: p.g ? '#f87171' : undefined }}>{p.g || '—'}</td>
                    <td className="py-1 text-right tabular-nums font-bold" style={{ color: gsv !== null ? svColor(gsv) : undefined }}>{pct(p.s - p.g, p.s)}</td>
                    <td className="py-1 text-right tabular-nums">{p.gaa}</td>
                    <td className="py-1 text-right tabular-nums font-bold" style={{ color: p.idx !== null && p.idx !== undefined ? svColor(p.idx * 100) : undefined }}>{p.idx !== null && p.idx !== undefined ? p.idx.toFixed(2) : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div>
          <div className="text-[9px] uppercase tracking-widest text-neutral-600 mb-1.5 font-semibold">By period</div>
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-black text-left">
                {['Period', 'Shots', 'GA', 'Saves', 'SV%'].map((h, i) => (
                  <th key={h} className={`py-1 text-[9px] uppercase tracking-widest text-neutral-600 ${i ? 'text-right' : ''}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {periodStats.map(p => {
                const psv = p.s > 0 ? 100 * (p.s - p.g) / p.s : null;
                return (
                  <tr key={p.period} className="border-b border-neutral-300">
                    <td className="py-1 pr-2 font-semibold">{p.period === '—' ? 'not set' : p.period}</td>
                    <td className="py-1 text-right tabular-nums">{p.s}</td>
                    <td className="py-1 text-right tabular-nums font-bold" style={{ color: p.g ? '#f87171' : undefined }}>{p.g || '—'}</td>
                    <td className="py-1 text-right tabular-nums">{p.s - p.g}</td>
                    <td className="py-1 text-right tabular-nums font-bold" style={{ color: psv !== null ? svColor(psv) : undefined }}>{pct(p.s - p.g, p.s)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Игры */}
      <div className="pb-avoid">
        <div className="text-[9px] uppercase tracking-widest text-neutral-600 mb-1.5 font-semibold">Games</div>
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-black text-left">
              {['Date', 'Opponent', 'Res', 'Sh', 'GA', 'SV%', 'Top zone'].map((h, i) => (
                <th key={h} className={`py-1 text-[9px] uppercase tracking-widest text-neutral-600 ${i > 2 ? 'text-right' : i === 2 ? 'text-center' : ''}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {statGames.map(g => {
              const gm = aggEvents(g.events);
              const t = totals(gm);
              let toiG = 0;
              Object.entries(g.toi || {}).forEach(([gid, v]) => { if (isGoalieSelected(gid)) toiG += (+v || 0); });
              let topZ: number | null = null, topS = -1;
              ZONES.filter(z => z.tier === 'sel').forEach(z => {
                const s = (gm[z.id] || { s: 0 }).s;
                if (s > topS) { topS = s; topZ = z.id; }
              });
              const r = g.result;
              const gfR = r ? +r.gf || 0 : 0, gaR = r ? +r.ga || 0 : 0;
              const res = r ? `${gfR}:${gaR}${r.dec ? ` ${r.dec}` : ''}` : '—';
              const gsv = t.s > 0 ? 100 * (t.s - t.g) / t.s : null;
              const resCol = !r ? undefined : gfR > gaR ? '#4ade80' : gfR < gaR ? '#f87171' : undefined;
              return (
                <tr key={g.id} className="border-b border-neutral-300">
                  <td className="py-1 pr-2 whitespace-nowrap">{fmtDate(g.date)}</td>
                  <td className="py-1 pr-2">{g.opponent || '—'}</td>
                  <td className="py-1 text-center font-bold tabular-nums" style={{ color: resCol }}>{res}</td>
                  <td className="py-1 text-right tabular-nums">{t.s}</td>
                  <td className="py-1 text-right tabular-nums font-bold" style={{ color: t.g ? '#f87171' : undefined }}>{t.g || '—'}</td>
                  <td className="py-1 text-right tabular-nums font-bold" style={{ color: gsv !== null ? svColor(gsv) : undefined }}>{pct(t.s - t.g, t.s)}</td>
                  <td className="py-1 text-right text-neutral-600">{topS > 0 ? `Z${topZ}` : '—'} <span className="text-neutral-400">{gaa(t.g, toiG) === '—' ? '' : ` (${gaa(t.g, toiG)} GAA)`}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Разбивка пропущенных */}
      {hasGoalEvents && (
        <div className="grid grid-cols-3 gap-5 pb-avoid">
          <div>
            <div className="text-[9px] uppercase tracking-widest text-neutral-600 mb-1.5 font-semibold">GA by strength</div>
            {['even', 'pk', 'pp', 'ea', 'ps'].filter(grp => strByGrp[grp]).map(grp => (
              <div key={grp} className="flex justify-between py-0.5 border-b border-neutral-300">
                <span>{STR_GRP_NAMES[grp]}</span><span className="font-bold tabular-nums">{strByGrp[grp]}</span>
              </div>
            ))}
          </div>
          <div>
            <div className="text-[9px] uppercase tracking-widest text-neutral-600 mb-1.5 font-semibold">GA by target</div>
            {tgtBreakdown.map(t => (
              <div key={t.name} className="flex justify-between py-0.5 border-b border-neutral-300">
                <span>{t.name}</span><span className="font-bold tabular-nums">{t.count}</span>
              </div>
            ))}
          </div>
          <div>
            <div className="text-[9px] uppercase tracking-widest text-neutral-600 mb-1.5 font-semibold">GA by play</div>
            {playBreakdown.map(p => (
              <div key={p.name} className="flex justify-between py-0.5 border-b border-neutral-300">
                <span>{p.name}</span><span className="font-bold tabular-nums">{p.count}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
