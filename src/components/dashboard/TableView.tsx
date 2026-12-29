import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import type { JobApplication } from '../../api/dashboardApi';
import { statedSalary } from './cardText';
import { RowActions, SrcBadge, StageCell, StatusPill, fmtDay } from './RoleBits';
import { VcBadge } from './YcBadge';
import { scoreColorVar } from './dashboardTokens';
import { vcBacker } from './roleSignals';
import { SECTIONS, lastActivity, sectionOf, sortSection, type SectionId } from './workspaceModel';

interface Props {
    rows: JobApplication[];
    sort: string;
    selectedId?: string;
    onSaved: (a: JobApplication) => void;
}

/**
 * The Notion-style table: one table, four sections. Review and To apply rank by score,
 * Active and Closed by last activity (unless a sort is picked above). Closed starts folded.
 */
export function TableView({ rows, sort, selectedId, onSaved }: Props) {
    const navigate = useNavigate();
    const [folded, setFolded] = useState<Set<SectionId>>(() => new Set(['closed']));

    const toggle = (id: SectionId) =>
        setFolded((f) => {
            const n = new Set(f);
            if (n.has(id)) n.delete(id);
            else n.add(id);
            return n;
        });

    const th = 'text-left text-xs font-medium px-3 py-2 whitespace-nowrap';
    const td = 'px-3 py-2.5 align-top';

    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm" style={{ borderCollapse: 'collapse', minWidth: 980 }}>
                <thead style={{ color: 'var(--db-muted)', position: 'sticky', top: 0, background: 'var(--db-bg)', zIndex: 1 }}>
                    <tr style={{ borderBottom: '1px solid var(--db-border)' }}>
                        <th className={th}>Score</th>
                        <th className={th}>Role</th>
                        <th className={th}>Status</th>
                        <th className={th}>Stage reached</th>
                        <th className={th}>Last activity</th>
                        <th className={th}>Salary</th>
                        <th className={th}>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {SECTIONS.map((sec) => {
                        const list = sortSection(rows.filter((r) => sectionOf(r) === sec.id), sec.by, sort);
                        if (!list.length) return null;
                        const isFolded = folded.has(sec.id);
                        return [
                            <tr key={sec.id} onClick={() => toggle(sec.id)} className="cursor-pointer" style={{ background: 'var(--db-surface)' }}>
                                <td colSpan={7} className="px-3 py-2 font-semibold">
                                    {isFolded ? '▸' : '▾'} {sec.label}{' '}
                                    <span className="font-normal text-xs" style={{ color: 'var(--db-muted)' }}>
                                        {list.length} · by {sort === 'smart' ? (sec.by === 'score' ? 'score' : 'last activity') : 'your sort'}
                                    </span>
                                </td>
                            </tr>,
                            ...(isFolded
                                ? []
                                : list.map((app) => {
                                      const backer = vcBacker(app);
                                      const last = lastActivity(app);
                                      const money = app.workspace?.money ?? {};
                                      const selected = app.id === selectedId;
                                      return (
                                          <tr
                                              key={app.id}
                                              onClick={() => navigate(`/dashboard/${app.id}`)}
                                              className="cursor-pointer"
                                              style={{
                                                  borderBottom: '1px solid var(--db-border)',
                                                  background: selected ? 'color-mix(in srgb, var(--db-accent) 10%, transparent)' : undefined,
                                                  boxShadow: backer ? 'inset 4px 0 0 var(--db-vc)' : undefined,
                                              }}
                                          >
                                              <td className={td}>
                                                  {app.score !== null && (
                                                      <span
                                                          className="inline-block px-2 py-0.5 rounded-md text-sm font-bold tabular-nums"
                                                          style={{
                                                              color: scoreColorVar(app.score),
                                                              background: `color-mix(in srgb, ${scoreColorVar(app.score)} 18%, transparent)`,
                                                          }}
                                                      >
                                                          {app.score}
                                                      </span>
                                                  )}
                                              </td>
                                              <td className={td} style={{ maxWidth: 340 }}>
                                                  <div className="font-semibold flex items-center gap-1.5 flex-wrap">
                                                      {app.company}
                                                      {backer && <VcBadge backer={backer} />}
                                                  </div>
                                                  <div className="text-[13px] truncate" style={{ color: 'var(--db-muted)' }}>
                                                      {app.title}
                                                  </div>
                                              </td>
                                              <td className={td}><StatusPill app={app} /></td>
                                              <td className={td}><StageCell app={app} /></td>
                                              <td className={td} style={{ maxWidth: 280, color: 'var(--db-muted)' }}>
                                                  {last ? (
                                                      <span className="text-[13px]">
                                                          <b style={{ color: 'var(--db-text)' }}>{fmtDay(last.date)}</b> <SrcBadge src={last.src} />
                                                          {last.text}
                                                      </span>
                                                  ) : (
                                                      <span className="text-xs">—</span>
                                                  )}
                                              </td>
                                              <td className={`${td} text-xs whitespace-nowrap`}>
                                                  {money.offer && <div>Offer {money.offer}</div>}
                                                  {money.want && <div style={{ color: 'var(--db-muted)' }}>Want {money.want}</div>}
                                                  {!money.offer && !money.want && statedSalary(app.salary_text) && (
                                                      <div className="truncate" style={{ maxWidth: 140, color: 'var(--db-muted)' }}>{statedSalary(app.salary_text)}</div>
                                                  )}
                                              </td>
                                              <td className={td}>
                                                  <div className="flex items-center gap-2">
                                                      <RowActions app={app} onSaved={onSaved} />
                                                      {app.jd_url && (
                                                          <a href={app.jd_url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} aria-label="Open posting" style={{ color: 'var(--db-muted)', minHeight: 0 }}>
                                                              <ExternalLink size={14} />
                                                          </a>
                                                      )}
                                                  </div>
                                              </td>
                                          </tr>
                                      );
                                  })),
                        ];
                    })}
                </tbody>
            </table>
        </div>
    );
}
