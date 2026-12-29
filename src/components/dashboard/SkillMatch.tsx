import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { SkillMatchData, SkillMatchRow } from '../../api/dashboardApi';
import { CopyButton } from './CopyButton';
import {
    DOC_LEVEL_COLOR,
    DOC_LEVEL_LABEL,
    MATCH_LEVEL_COLOR,
    MATCH_LEVEL_LABEL,
    documentCoverage,
    matchBreakdown,
    needsSurfacing,
} from './skillMatchModel';

function Pill({ label, color }: { label: string; color: string }) {
    return (
        <span
            className="db-tag shrink-0 self-start font-medium"
            style={{ color, background: `color-mix(in srgb, ${color} 14%, transparent)` }}
        >
            {label}
        </span>
    );
}

function MatchCell({ row }: { row: SkillMatchRow }) {
    return (
        <div className="flex flex-col gap-1">
            <Pill label={MATCH_LEVEL_LABEL[row.match.level]} color={MATCH_LEVEL_COLOR[row.match.level]} />
            {row.match.evidence && (
                <p className="db-body" style={{ color: 'var(--db-text)' }}>
                    {row.match.evidence}
                </p>
            )}
        </div>
    );
}

function DocBlock({ name, doc }: { name: string; doc: SkillMatchRow['cv'] }) {
    return (
        <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
                <span className="db-meta font-medium" style={{ color: 'var(--db-muted)' }}>
                    {name}
                </span>
                <Pill label={DOC_LEVEL_LABEL[doc.level]} color={DOC_LEVEL_COLOR[doc.level]} />
            </div>
            {doc.evidence && (
                <p className="db-body" style={{ color: 'var(--db-muted)' }}>
                    {doc.evidence}
                </p>
            )}
            {doc.fix && (
                <div className="flex items-start justify-between gap-2 p-2 rounded-lg" style={{ background: 'var(--db-surface)' }}>
                    <p className="db-body">
                        <span className="font-semibold" style={{ color: 'var(--db-accent)' }}>
                            Add:{' '}
                        </span>
                        {doc.fix}
                    </p>
                    <CopyButton text={doc.fix} />
                </div>
            )}
        </div>
    );
}

function Requirement({ row }: { row: SkillMatchRow }) {
    return (
        <div className="flex flex-col gap-1">
            <p className="db-body font-medium">{row.requirement}</p>
            {row.kind === 'nice' && (
                <span className="db-meta" style={{ color: 'var(--db-muted)' }}>
                    Nice to have
                </span>
            )}
        </div>
    );
}

/**
 * The role's requirements as rows: does Richard's real experience cover each one,
 * and do his CV and LinkedIn show it (a recruiter only ever sees those two).
 *
 * Two layouts are rendered and the stylesheet shows one (`.dashboard-skill-*` in dashboard.css): the
 * three-column table when this section is wide enough, stacked cards when it is not. The width that
 * matters is the section's own (it depends on how wide he drags the queue drawer), which a container
 * query answers before the first paint, with no measuring in JavaScript.
 */
export function SkillMatch({ data }: { data: SkillMatchData & { rows: SkillMatchRow[] } }) {
    const [open, setOpen] = useState(false);
    const [onlyFixes, setOnlyFixes] = useState(false);
    const { summary } = data;
    const rows = onlyFixes ? data.rows.filter(needsSurfacing) : data.rows;
    const cv = documentCoverage(summary, 'cv');
    const linkedin = documentCoverage(summary, 'linkedin');

    return (
        <section className="dashboard-skill-match" aria-label="Requirements versus my profile">
            <div className="flex items-baseline justify-between gap-4">
                <h2 className="db-heading">Requirements vs my profile</h2>
                <span className="db-meta" style={{ color: 'var(--db-muted)' }}>
                    Analyzed {data.analyzed_on}
                </span>
            </div>

            {data.verdict && (
                <p className="db-body mt-2" style={{ color: 'var(--db-text)' }}>
                    {data.verdict}
                </p>
            )}

            <p className="db-body mt-2 flex flex-wrap gap-x-4 gap-y-1" style={{ color: 'var(--db-muted)' }}>
                <span>Skills: {matchBreakdown(summary)}</span>
                {cv.of > 0 && <span>CV shows {cv.shown} of {cv.of}</span>}
                {linkedin.of > 0 && <span>LinkedIn shows {linkedin.shown} of {linkedin.of}</span>}
            </p>

            <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="db-btn mt-4">
                {open ? 'Hide requirements' : `Show ${data.rows.length} requirements${summary.to_surface > 0 ? `, ${summary.to_surface} to fix` : ''}`}
                <ChevronDown size={16} style={{ transform: open ? 'rotate(180deg)' : undefined, transition: 'transform 0.2s' }} />
            </button>

            {open && <>
            {(data.cv_used || data.linkedin_used) && (
                <p className="db-meta mt-2" style={{ color: 'var(--db-muted)' }}>
                    Compared against {[data.cv_used && `CV: ${data.cv_used}`, data.linkedin_used && `LinkedIn: ${data.linkedin_used}`]
                        .filter(Boolean)
                        .join(' · ')}
                </p>
            )}

            {summary.to_surface > 0 && (
                <label className="flex items-center gap-2 mt-4 db-body cursor-pointer">
                    <input type="checkbox" checked={onlyFixes} onChange={(e) => setOnlyFixes(e.target.checked)} />
                    Only what to fix ({summary.to_surface}): skills you have that the CV or LinkedIn do not fully show
                </label>
            )}

            <table className="dashboard-skill-table w-full table-fixed border-collapse mt-4 text-left">
                <thead>
                    <tr style={{ color: 'var(--db-muted)' }}>
                        <th className="w-[28%] py-2 pr-4 db-meta font-medium">Requirement</th>
                        <th className="w-[32%] py-2 pr-4 db-meta font-medium">My skills</th>
                        <th className="py-2 db-meta font-medium">CV and LinkedIn</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row, i) => (
                        <tr key={`${row.requirement}-${i}`} className="align-top" style={{ borderTop: '1px solid var(--db-border)' }}>
                            <td className="py-4 pr-4">
                                <Requirement row={row} />
                            </td>
                            <td className="py-4 pr-4">
                                <MatchCell row={row} />
                            </td>
                            <td className="py-4">
                                <div className="flex flex-col gap-4">
                                    <DocBlock name="CV" doc={row.cv} />
                                    <DocBlock name="LinkedIn" doc={row.linkedin} />
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            <div className="dashboard-skill-cards mt-4">
                {rows.map((row, i) => (
                    <div
                        key={`${row.requirement}-${i}`}
                        className="p-4 rounded-xl flex flex-col gap-4"
                        style={{ background: 'var(--db-surface-2)' }}
                    >
                        <Requirement row={row} />
                        <MatchCell row={row} />
                        <DocBlock name="CV" doc={row.cv} />
                        <DocBlock name="LinkedIn" doc={row.linkedin} />
                    </div>
                ))}
            </div>

            {rows.length === 0 && (
                <p className="db-body mt-4" style={{ color: 'var(--db-muted)' }}>
                    Nothing to fix: everything you match is already visible in your CV and LinkedIn.
                </p>
            )}
            </>}
        </section>
    );
}
