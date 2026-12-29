import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, ExternalLink } from 'lucide-react';
import type { JobApplication } from '../../api/dashboardApi';
import { statedSalary } from './cardText';
import { RowActions, ScoreBadge, SrcBadge, StageCell, StatusPill, fmtDay } from './RoleBits';
import { VcBadge } from './YcBadge';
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

    return (
        <div className="overflow-x-auto pb-8">
            <table className="db-table">
                <thead>
                    <tr>
                        <th style={{ width: 80 }}>Score</th>
                        <th>Role</th>
                        <th>Status</th>
                        <th>Last activity</th>
                        <th>Pay</th>
                        <th><span className="sr-only">Actions</span></th>
                    </tr>
                </thead>
                <tbody>
                    {SECTIONS.map((sec) => {
                        const list = sortSection(rows.filter((r) => sectionOf(r) === sec.id), sec.by, sort);
                        if (!list.length) return null;
                        const isFolded = folded.has(sec.id);
                        return [
                            <tr key={sec.id}>
                                <td colSpan={6} className="db-group">
                                    <button onClick={() => toggle(sec.id)} aria-expanded={!isFolded} className="inline-flex items-center gap-2" style={{ minHeight: 32 }}>
                                        <ChevronDown size={16} style={{ color: 'var(--db-muted)', transform: isFolded ? 'rotate(-90deg)' : undefined }} aria-hidden />
                                        <span className="db-heading">{sec.label}</span>
                                        <span className="db-body" style={{ color: 'var(--db-muted)' }}>{list.length}</span>
                                        <span className="db-meta" style={{ color: 'var(--db-faint)' }}>
                                            by {sort === 'smart' ? (sec.by === 'score' ? 'score' : 'last activity') : 'your sort'}
                                        </span>
                                    </button>
                                </td>
                            </tr>,
                            ...(isFolded
                                ? []
                                : list.map((app) => {
                                      const backer = vcBacker(app);
                                      const last = lastActivity(app);
                                      const money = app.workspace?.money ?? {};
                                      const pay = money.offer || statedSalary(app.salary_text);
                                      return (
                                          <tr key={app.id} onClick={() => navigate(`/dashboard/${app.id}`)} className="db-row" data-selected={app.id === selectedId}>
                                              <td><ScoreBadge score={app.score} /></td>
                                              <td style={{ maxWidth: 360 }}>
                                                  <div className="db-lead font-semibold flex items-center gap-2">
                                                      <span className="truncate">{app.company}</span>
                                                      {backer && <VcBadge backer={backer} />}
                                                  </div>
                                                  <div className="truncate" style={{ color: 'var(--db-muted)' }}>{app.title}</div>
                                              </td>
                                              <td>
                                                  <div className="flex flex-col items-start gap-1">
                                                      <StatusPill app={app} />
                                                      <StageCell app={app} />
                                                  </div>
                                              </td>
                                              <td style={{ maxWidth: 280, color: 'var(--db-muted)' }}>
                                                  {last && (
                                                      <>
                                                          <div className="truncate"><SrcBadge src={last.src} />{last.text}</div>
                                                          <div className="db-meta" style={{ color: 'var(--db-faint)' }}>{fmtDay(last.date)}</div>
                                                      </>
                                                  )}
                                              </td>
                                              <td style={{ maxWidth: 200 }}>
                                                  {pay && <div className="truncate" title={pay}>{pay}</div>}
                                                  {money.want && <div className="db-meta truncate" style={{ color: 'var(--db-faint)' }}>You want {money.want}</div>}
                                              </td>
                                              <td>
                                                  <div className="flex items-center justify-end gap-2">
                                                      <RowActions app={app} onSaved={onSaved} />
                                                      {app.jd_url && (
                                                          <a href={app.jd_url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} aria-label="Open posting" title="Open posting" className="db-btn db-btn--quiet db-btn--icon">
                                                              <ExternalLink size={16} />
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
