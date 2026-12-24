import React, { useMemo } from 'react';
import { useStore } from '../store';
import { ZONES, PERIODS, STRENGTHS, STR_GRP_COLORS, STR_GRP_NAMES } from '../types';
import { pct, gaa, fmtDate, goalieOfRecord } from '../utils/stats';
import { qualityStats } from '../utils/quality';
import { ACCENT, INK, svColor, gaColor, inkOn, MICRO, HEAD, EXP, EXP_TITLE } from '../utils/colors';
import { IconRink } from '../components/Icons';

export default function DashboardPage() {
  const games = useStore(s => s.games);
  const goalies = useStore(s => s.goalies);
  const activeSeasonId = useStore(s => s.activeSeasonId);
  const seasons = useStore(s => s.seasons);
  const [filterGoalie, setFilterGoalie] = React.useState('');

  const goalieIds = filterGoalie ? [filterGoalie] : goalies.map(p => p.id);

  // Все метрики — только по играм активного сезона
  const seasonGames = useMemo(
    () => (activeSeasonId ? games.filter(g => g.seasonId === activeSeasonId) : games),
    [games, activeSeasonId]
  );
  const activeSeasonName = seasons.find(s => s.id === activeSeasonId)?.name || '';

  // Summary per goalie across ALL games
  const summary = useMemo(() => {
    const per: Record<string, { games: Set<string>; s: number; g: number; toi: number; w: number; l: number; t: number }> = {};
    goalieIds.forEach(id => { per[id] = { games: new Set(), s: 0, g: 0, toi: 0, w: 0, l: 0, t: 0 }; });

    seasonGames.forEach(g => {
      g.events.forEach(e => {
        if (!per[e.g]) return;
        per[e.g].games.add(g.id);
        per[e.g].s++;
        if (e.t === 'goal') per[e.g].g++;
      });
      if (g.toi) {
        goalieIds.forEach(id => { if (g.toi[id]) per[id].toi += (+g.toi[id] || 0); });
      }
      if (g.result && g.result.gf != null && g.result.ga != null) {
        // Решение W/L/T — только вратарю, который его заработал (goalieOfRecord),
        // иначе в матче с двумя вратарями победа шла обоим
        const rec = goalieOfRecord(g);
        if (rec && per[rec]) {
          const gf = +g.result.gf || 0, ga = +g.result.ga || 0;
          if (gf > ga) per[rec].w++;
          else if (gf < ga) per[rec].l++;
          else per[rec].t++;
        }
      }
    });

    return goalies.filter(p => goalieIds.includes(p.id)).map(p => {
      const r = per[p.id];
      const ng = r ? r.games.size : 0;
      const qq = qualityStats(seasonGames.flatMap(g => g.events.filter(e => e.g === p.id)));
      return { ...p, ...r, ng, gaaVal: gaa(r?.g || 0, r?.toi || 0), idx: qq.quality };
    });
  }, [seasonGames, goalies, goalieIds]);

  // Per-game SV% series for sparklines (last 8 games played)
  const spark = useMemo(() => {
    const sorted = [...seasonGames].sort((a, b) => a.date < b.date ? -1 : 1);
    return goalies.filter(p => goalieIds.includes(p.id)).map(p => {
      const pts: { date: string; sv: number | null; shots: number; goals: number; opp: string }[] = [];
      sorted.forEach(g => {
        let s = 0, gg = 0;
        g.events.forEach(e => { if (e.g === p.id) { s++; if (e.t === 'goal') gg++; } });
        if (s > 0) pts.push({ date: g.date, sv: 100 * (s - gg) / s, shots: s, goals: gg, opp: g.opponent || '' });
      });
      return { id: p.id, name: p.name, pts: pts.slice(-8) };
    });
  }, [seasonGames, goalies, goalieIds]);

  // Zone grid per goalie (danger zones only) — с тепловой заливкой
  const zoneGrid = useMemo(() => {
    return goalies.filter(p => goalieIds.includes(p.id)).map(p => {
      const zm: Record<number, { s: number; g: number }> = {};
      seasonGames.forEach(g => {
        g.events.forEach(e => {
          if (e.g !== p.id) return;
          if (!zm[e.z]) zm[e.z] = { s: 0, g: 0 };
          zm[e.z].s++;
          if (e.t === 'goal') zm[e.z].g++;
        });
      });
      let totalS = 0, totalG = 0, maxS = 0;
      const zones = ZONES.filter(z => z.tier === 'sel').map(z => {
        const c = zm[z.id] || { s: 0, g: 0 };
        totalS += c.s; totalG += c.g;
        maxS = Math.max(maxS, c.s);
        return { ...z, ...c };
      });
      // худшая зона: минимальный SV% среди зон с заметным объёмом (≥3 броска)
      let worst: number | null = null;
      zones.forEach(z => {
        if (z.s >= 3 && (worst === null || z.g / z.s > zones.find(zz => zz.id === worst)!.g / zones.find(zz => zz.id === worst)!.s)) worst = z.id;
      });
      return { name: p.name, id: p.id, zones, totalS, totalG, maxS, worst };
    });
  }, [seasonGames, goalies, goalieIds]);

  // Period performance per goalie
  const periodPerf = useMemo(() => {
    return goalies.filter(p => goalieIds.includes(p.id)).map(p => {
      const pm: Record<string, { s: number; g: number }> = {};
      seasonGames.forEach(g => {
        g.events.forEach(e => {
          if (e.g !== p.id) return;
          const per = e.p || '—';
          if (!pm[per]) pm[per] = { s: 0, g: 0 };
          pm[per].s++;
          if (e.t === 'goal') pm[per].g++;
        });
      });
      return { name: p.name, id: p.id, photo: p.photo, periods: PERIODS.map(per => ({ period: per, ...(pm[per] || { s: 0, g: 0 }) })) };
    });
  }, [seasonGames, goalies, goalieIds]);

  // Recent form (last 5 games per goalie)
  const recentForm = useMemo(() => {
    const sorted = [...seasonGames].sort((a, b) => a.date < b.date ? -1 : 1);
    return goalies.filter(p => goalieIds.includes(p.id)).map(p => {
      const goalieGames = sorted.filter(g => g.events.some(e => e.g === p.id)).slice(-5);
      return {
        name: p.name, id: p.id,
        games: goalieGames.map(g => {
          let gs = 0, gg = 0;
          g.events.forEach(e => { if (e.g === p.id) { gs++; if (e.t === 'goal') gg++; } });
          return { date: g.date, opponent: g.opponent, shots: gs, goals: gg, sv: gs > 0 ? 100 * (gs - gg) / gs : null };
        })
      };
    });
  }, [seasonGames, goalies, goalieIds]);

  // Breakdown per goalie
  const breakdowns = useMemo(() => {
    return goalies.filter(p => goalieIds.includes(p.id)).map(p => {
      const goalEvents: { str?: string; tgt?: string; play?: string[] }[] = [];
      seasonGames.forEach(g => {
        g.events.forEach(e => {
          if (e.g === p.id && e.t === 'goal') goalEvents.push(e);
        });
      });
      const byGrp: Record<string, number> = {};
      goalEvents.forEach(e => {
        let grp = 'none';
        const found = STRENGTHS.find(st => st.id === (e.str || ''));
        if (found) grp = found.grp;
        byGrp[grp] = (byGrp[grp] || 0) + 1;
      });
      return { name: p.name, id: p.id, total: goalEvents.length, byGrp };
    }).filter(x => x.total > 0);
  }, [seasonGames, goalies, goalieIds]);

  const empty = seasonGames.length === 0;

  // ── SVG sparkline ──────────────────────────────────────
  const Spark = ({ pts }: { pts: { date: string; sv: number | null; shots: number; goals: number; opp: string }[] }) => {
    if (pts.length < 2) return <div className="h-12" />;
    const W = 200, H = 48, PAD = 6;
    const lo = Math.min(...pts.map(p => p.sv ?? 100)) - 2;
    const hi = Math.max(...pts.map(p => p.sv ?? 0)) + 2;
    const x = (i: number) => PAD + i * (W - 2 * PAD) / (pts.length - 1);
    const y = (v: number) => H - PAD - (v - lo) / (hi - lo) * (H - 2 * PAD);
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.sv!).toFixed(1)}`).join(' ');
    const avg = pts.reduce((a, p) => a + p.sv!, 0) / pts.length;
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-12" preserveAspectRatio="none" aria-hidden="true">
        <path d={`${d} L${x(pts.length - 1).toFixed(1)},${H - PAD} L${x(0).toFixed(1)},${H - PAD} Z`} fill={INK} opacity="0.06" />
        <line x1={PAD} x2={W - PAD} y1={y(avg)} y2={y(avg)} stroke={INK} strokeWidth="0.7" strokeDasharray="3 3" opacity="0.35" />
        <path d={d} fill="none" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
        {pts.map((p, i) => (
          <circle key={i} cx={x(i)} cy={y(p.sv!)} r="2.6" fill={svColor(p.sv!)} stroke="#fff" strokeWidth="1">
            <title>{`${fmtDate(p.date)}${p.opp ? ' vs ' + p.opp : ''}: ${p.shots - p.goals}/${p.shots} — SV ${p.sv!.toFixed(1)}%`}</title>
          </circle>
        ))}
      </svg>
    );
  };

  return (
    <div className="space-y-4">
      {/* Filter — пилюли, неактивные на 25% прозрачности */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <span className={MICRO}>Goalies Dashboard</span>
        {activeSeasonName && <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-acc/10 text-acc uppercase tracking-wider">{activeSeasonName}</span>}
        <span className="flex-1" />
        {[{ id: '', name: 'All' }, ...goalies].map(p => (
          <button
            key={p.id}
            onClick={() => setFilterGoalie(p.id)}
            className="text-[11px] uppercase tracking-[0.12em] font-semibold pb-1 border-b-2 transition-opacity"
            style={{
              opacity: filterGoalie === p.id ? 1 : 0.45,
              borderColor: filterGoalie === p.id ? ACCENT : 'transparent',
              color: INK,
            }}
          >
            {p.name}
          </button>
        ))}
      </div>

      {empty && (
        <div className="card p-10 flex flex-col items-center gap-2 text-center">
          <span className="text-mut/70" aria-hidden="true"><IconRink size={36} /></span>
          <span className="text-sm font-semibold text-ink">No games recorded yet</span>
          <span className="text-xs text-mut">Add games on the Game tab to see the dashboard</span>
        </div>
      )}

      {!empty && (
        <>
          {/* KPI cards with sparklines */}
          <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
            {summary.map((p, i) => {
              const sp = spark.find(s => s.id === p.id);
              const svVal = p.s > 0 ? 100 * (p.s - p.g) / p.s : null;
              return (
                <div key={p.id} className="card p-5 fade-row" style={{ ['--i' as any]: i }}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {(p as any).photo
                        ? <img src={(p as any).photo} alt="" className="w-11 h-11 rounded-full object-cover bg-panel2 shrink-0 ring-1 ring-line/20" />
                        : <span className="w-11 h-11 rounded-full bg-panel2 border border-line/40 flex items-center justify-center text-xs font-bold text-mut shrink-0" aria-hidden="true">{p.name.trim().slice(0, 2).toUpperCase()}</span>}
                      <div className="min-w-0">
                        <div className="font-bold text-sm truncate">{p.name}</div>
                        {p.w + p.l + p.t > 0 ? (
                          <div className="flex items-center gap-1 mt-1">
                            {p.w > 0 && <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-ok/15 text-ok">{p.w} W</span>}
                            {p.l > 0 && <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-goal/15 text-goal">{p.l} L</span>}
                            {p.t > 0 && <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-panel2 text-mut">{p.t} T</span>}
                          </div>
                        ) : (
                          <div className={MICRO + ' mt-1'}>Record —</div>
                        )}
                      </div>
                    </div>
                    {svVal !== null && (
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="relative w-14 h-14" title={`${p.s - p.g}/${p.s} saves · season`}>
                          <div className="w-14 h-14 rounded-full" style={{ background: `conic-gradient(${svColor(svVal)} ${Math.min(100, svVal) * 3.6}deg, rgb(var(--panel2)) 0deg)` }} />
                          <div className="absolute inset-[6px] rounded-full bg-card flex items-center justify-center border border-line/10">
                            <span className="text-sm font-black tabular-nums" style={{ color: svColor(svVal) }}>{svVal.toFixed(0)}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-black tabular-nums leading-none" style={{ color: svColor(svVal) }}>{svVal.toFixed(1)}</div>
                          <div className={MICRO + ' mt-1'}>SV% · {p.s - p.g}/{p.s}</div>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="mt-3">{sp && <Spark pts={sp.pts} />}</div>
                  <div className="mt-3 pt-3 border-t border-line/60 grid grid-cols-4 gap-2 text-center">
                    {[
                      ['Games', p.ng, false],
                      ['GAA', p.gaaVal, false],
                      ['Minutes', p.toi ? Math.round(p.toi) : '—', false],
                      ['Index', (p as any).idx !== null && (p as any).idx !== undefined ? (p as any).idx.toFixed(2) : '—', true],
                    ].map(([l, v, exp]) => (
                      <div key={l as string} title={exp ? EXP_TITLE : undefined}>
                        <div className="text-base font-bold tabular-nums" style={{ color: exp ? ACCENT : undefined }}>{v}</div>
                        <div className={MICRO + ' mt-0.5'}>{l}{exp ? <span className={EXP + ' ml-1'}>exp</span> : null}</div>
                      </div>
                    ))}
                  </div>
                  {sp && sp.pts.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-line/60 space-y-1">
                      {sp.pts.slice(-3).reverse().map((pt, i) => (
                        <div key={i} className="flex items-center gap-2 text-[11px]">
                          <span className="text-mut tabular-nums w-12 shrink-0">{fmtDate(pt.date).slice(0, 5)}</span>
                          <span className="truncate flex-1">{pt.opp || '—'}</span>
                          <span className="font-bold tabular-nums" style={{ color: svColor(pt.sv!) }}>{pt.sv!.toFixed(1)}%</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Zone heat table */}
          <div className="card p-4">
            <div className="flex items-baseline gap-3 mb-3">
              <h3 className={HEAD}>Shots by zone</h3>
              <span className="text-[11px] text-mut">danger zones 1–7 · SV% on heat · ring marks worst zone</span>
            </div>
            <div className="overflow-x-auto"><table className="w-full text-sm focus-cascade">
              <thead>
                <tr className="text-left border-b border-line" style={{ opacity: 0.45 }}>
                  <th className={`${MICRO} py-2 pr-3 font-semibold`}>Goalie</th>
                  {ZONES.filter(z => z.tier === 'sel').map(z => <th key={z.id} className={`${MICRO} py-2 px-2 text-center font-semibold`}>Z{z.id}</th>)}
                  <th className={`${MICRO} py-2 px-2 text-center font-semibold`}>Total</th>
                </tr>
              </thead>
              <tbody>
                {zoneGrid.map((row, ri) => {
                  const gp = goalies.find(g => g.id === row.id);
                  return (
                    <tr key={row.id} className="border-b border-line/50 fade-row" style={{ ['--i' as any]: ri + 2, transition: 'opacity 0.15s' }}>
                      <td className="py-2 pr-3 font-medium whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          {gp?.photo && <img src={gp.photo} alt="" className="w-6 h-6 rounded-full object-cover bg-panel2" />}
                          {row.name}
                        </div>
                      </td>
                      {row.zones.map(z => {
                        const sv = z.s > 0 ? 100 * (z.s - z.g) / z.s : null;
                        const col = sv !== null ? svColor(sv) : INK;
                        const a = row.maxS > 0 ? 0.08 + 0.22 * (z.s / row.maxS) : 0;
                        const isWorst = row.worst === z.id;
                        return (
                          <td key={z.id} className="p-1 text-center tabular-nums">
                            <span
                              className="inline-flex items-center justify-center w-14 h-7 rounded-md text-xs font-bold"
                              style={{
                                background: z.s > 0 ? `${col}${Math.round(a * 255).toString(16).padStart(2, '0')}` : 'transparent',
                                color: z.s > 0 ? col : 'var(--mut)',
                                boxShadow: isWorst ? `inset 0 0 0 2px ${ACCENT}` : (z.s > 0 ? `inset 0 0 0 1px ${col}55` : 'none'),
                              }}
                              title={z.s > 0 ? `${z.s} shots / ${z.g} GA — SV ${sv!.toFixed(1)}%` : 'No shots'}
                            >
                              {z.s > 0 ? sv!.toFixed(0) : '—'}
                            </span>
                          </td>
                        );
                      })}
                      <td className="py-2 px-2 text-center tabular-nums font-bold whitespace-nowrap">
                        {row.totalS ? `${pct(row.totalS - row.totalG, row.totalS)} (${row.totalS - row.totalG}/${row.totalS})` : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table></div>
          </div>

          {/* GA breakdown */}
          {breakdowns.length > 0 && (
            <div className="card p-4">
              <h3 className={HEAD + ' mb-3'}>Goals-against breakdown</h3>
              <div className="divide-y divide-line/60">
                {breakdowns.map(bd => (
                  <div key={bd.id} className="py-2.5 flex flex-wrap items-baseline gap-x-6 gap-y-1">
                    <span className="font-bold text-sm w-40 truncate">{bd.name}</span>
                    <span className="text-xs text-mut tabular-nums">{bd.total} GA</span>
                    <span className="flex flex-wrap gap-x-5">
                      {['even', 'pk', 'pp', 'ea', 'ps'].map(grp => {
                        if (!bd.byGrp[grp]) return null;
                        return (
                          <span key={grp} className="inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums">
                            <span className="w-2 h-2 rounded-full" style={{ background: STR_GRP_COLORS[grp] }} />
                            {STR_GRP_NAMES[grp]} <span className="font-bold">{bd.byGrp[grp]}</span>
                          </span>
                        );
                      })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Goals by period — просто количество голов за период */}
          <div className="card p-4">
            <div className="flex items-baseline gap-3 mb-3">
              <h3 className={HEAD}>Goals by period · season</h3>
              <span className="text-[11px] text-mut">GA per period · under = saves/shots · green = none, warmer = more</span>
            </div>
            <div className="divide-y divide-line/60">
              {periodPerf.map((row, ri) => {
                const totalGa = row.periods.reduce((a, p) => a + p.g, 0);
                return (
                  <div key={row.id} className="py-3 flex items-center gap-4 fade-row" style={{ ['--i' as any]: ri }}>
                    <div className="flex items-center gap-2 w-44 shrink-0 min-w-0">
                      {row.photo && <img src={row.photo} alt="" className="w-6 h-6 rounded-full object-cover bg-panel2 shrink-0" />}
                      <span className="font-bold text-sm truncate">{row.name}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {PERIODS.map(per => {
                        const p = row.periods.find(x => x.period === per);
                        if (!p || p.s === 0) return null;
                        const col = gaColor(p.g);
                        return (
                          <div key={per} className="text-center" title={`Period ${per}: ${p.g} GA · ${p.s} shots · SV ${(100 * (p.s - p.g) / p.s).toFixed(1)}%`}>
                            <div
                              className="w-12 h-11 rounded-lg inline-flex items-center justify-center text-lg font-black tabular-nums"
                              style={{ color: col, background: `${col}18`, boxShadow: `inset 0 0 0 1px ${col}55` }}
                            >
                              {p.g}
                            </div>
                            <div className="text-[10px] font-bold text-mut mt-1">{per}</div>
                            <div className="text-[10px] tabular-nums text-mut/80">{p.s - p.g}/{p.s}</div>
                          </div>
                        );
                      })}
                    </div>
                    <span className="flex-1" />
                    <div className="text-right shrink-0">
                      <div className="text-lg font-black tabular-nums leading-none" style={{ color: gaColor(totalGa) }}>{totalGa}</div>
                      <div className={MICRO + ' mt-1'}>total GA</div>
                    </div>
                  </div>
                );
              })}
              {!periodPerf.length && <div className="text-sm text-mut py-2">No goalies.</div>}
            </div>
          </div>

          {/* Recent form — полоса игровых квадратов */}
          <div className="card p-4">
            <h3 className={HEAD + ' mb-3'}>Recent form · last 5 games</h3>
            <div className="divide-y divide-line/60">
              {recentForm.map(row => (
                <div key={row.id} className="py-2.5 flex items-center gap-4">
                  <span className="font-bold text-sm w-40 truncate shrink-0">{row.name}</span>
                  <div className="flex gap-1.5">
                    {row.games.map((g, i) => (
                      <span
                        key={i}
                        className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[10px] font-black tabular-nums"
                        style={{ background: g.sv === null ? '#8596b0' : svColor(g.sv), color: inkOn(g.sv === null ? '#8596b0' : svColor(g.sv)) }}
                        title={`${fmtDate(g.date)}${g.opponent ? ' vs ' + g.opponent : ''}: ${g.shots - g.goals}/${g.shots} — SV ${g.sv?.toFixed(1) ?? '—'}%`}
                      >
                        {g.sv === null ? '—' : g.sv.toFixed(0)}
                      </span>
                    ))}
                    {!row.games.length && <span className="text-xs text-mut">No games recorded.</span>}
                  </div>
                  <span className="flex-1" />
                  {row.games.length > 0 && (() => {
                    const avg = row.games.reduce((a, g) => a + (g.sv ?? 0), 0) / row.games.length;
                    return <span className="text-sm font-bold tabular-nums" style={{ color: svColor(avg) }}>{avg.toFixed(1)}% avg</span>;
                  })()}
                </div>
              ))}
              {!recentForm.length && <div className="text-sm text-mut py-2">No goalies.</div>}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
