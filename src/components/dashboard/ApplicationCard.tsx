import type { KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import type { JobApplication } from '../../api/dashboardApi';
import { ScoreBadge, StageCell, StatusPill } from './RoleBits';
import { DuplicateChip } from './DuplicateChip';
import { ReturnChip } from './ReturnChip';
import { RoleTags } from './RoleTags';
import { VcBadge } from './YcBadge';
import { vcBacker } from './roleSignals';
import { cardMeta } from './cardText';
import { freshnessHint, freshnessShortFor } from './dashboardTokens';
import { bucketOf, dropReasonLabel, laneShort, statusLabel } from './queueBuckets';
import { isDuplicate } from './reviewModel';
import { hasSkillMatch } from './skillMatchModel';

interface ApplicationCardProps {
    application: JobApplication;
    /** This role is open in the detail pane. */
    selected?: boolean;
    /** Show the status. Off when the queue is filtered to a single bucket: every card would repeat it. */
    showBucket?: boolean;
}

const TRACKING_BUCKETS = ['applied', 'interviewing', 'offer', 'closed'];
const SET_ASIDE_STATUSES = ['Rejected', 'Cold', 'Dropped'];

/**
 * One role in the queue, read in the table's order: score, company, title, then where and how old,
 * then the state chips (bucket, lane, review tags, what is left to fix in the CV).
 */
export function ApplicationCard({ application, selected = false, showBucket = true }: ApplicationCardProps) {
    const navigate = useNavigate();
    const bucket = bucketOf(application);
    const open = () => navigate(`/dashboard/${application.id}`);
    const onKeyDown = (e: KeyboardEvent) => {
        // Keys pressed on the posting link inside the card are the link's own (Enter opens it).
        if (e.target !== e.currentTarget) return;
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            open();
        }
    };

    const cut = bucket === 'dropped' || bucket === 'didnt_pass' ? dropReasonLabel(application.drop_reason) : null;
    // A role he applied to but also rejected: the stage bucket wins, so say the verdict next to it.
    const verdict =
        TRACKING_BUCKETS.includes(bucket) && SET_ASIDE_STATUSES.includes(application.status)
            ? statusLabel(application.status)
            : null;
    const backer = vcBacker(application);
    const skill = hasSkillMatch(application.skill_match) ? application.skill_match.summary : null;

    return (
        <div
            role="button"
            tabIndex={0}
            onClick={open}
            onKeyDown={onKeyDown}
            aria-current={selected ? 'true' : undefined}
            className="w-full text-left px-4 py-4 flex flex-col gap-2 cursor-pointer active:opacity-70 transition-opacity"
            style={{
                borderBottom: '1px solid var(--db-line)',
                background: selected ? 'color-mix(in srgb, var(--db-accent) 12%, transparent)' : undefined,
            }}
        >
            <div className="flex items-start gap-4">
                <ScoreBadge score={application.score} />
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                        <span className="db-lead font-semibold truncate">{application.company}</span>
                        {backer && <VcBadge backer={backer} />}
                    </div>
                    <p className="db-body line-clamp-2">{application.title}</p>
                    <p className="db-meta mt-1 flex items-center gap-2" style={{ color: 'var(--db-muted)' }}>
                        <span className="truncate">{cardMeta(application)}</span>
                        <span
                            className="shrink-0"
                            style={{ color: 'var(--db-faint)' }}
                            title={freshnessHint(application.posted_date, application.posted_date_source)}
                        >
                            {freshnessShortFor(application.posted_date, application.posted_date_source)}
                        </span>
                    </p>
                </div>
                {application.jd_url && (
                    <a
                        href={application.jd_url}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="db-btn db-btn--quiet db-btn--icon"
                        aria-label="Open posting"
                        title="Open posting"
                    >
                        <ExternalLink size={16} />
                    </a>
                )}
            </div>

            <div className="flex items-center gap-2 flex-wrap" style={{ paddingLeft: 56 }}>
                {showBucket && <StatusPill app={application} />}
                {showBucket && <StageCell app={application} />}
                {isDuplicate(application) && <DuplicateChip />}
                <ReturnChip application={application} />
                {verdict && (
                    <span className="db-meta" style={{ color: 'var(--db-muted)' }}>
                        {verdict}
                    </span>
                )}
                {cut && (
                    <span
                        className="db-tag"
                    >
                        {cut}
                    </span>
                )}
                {application.group && (
                    <span
                        className="db-tag"
                    >
                        {laneShort(application.group)}
                    </span>
                )}
                <RoleTags tags={application.tags?.filter((t) => t !== 'salary_unknown')} inline />
                {skill && (
                    <span
                        className="db-tag"
                        title="How many of the JD's requirements your skills cover strongly, out of all it asks for. 'To fix' counts skills you have that your CV or LinkedIn do not fully show."
                    >
                        {skill.match_strong}/{skill.requirements} strong
                        {skill.to_surface > 0 && (
                            <span style={{ color: 'var(--db-text)' }}>
                                {skill.to_surface} to fix
                            </span>
                        )}
                    </span>
                )}
            </div>
        </div>
    );
}
