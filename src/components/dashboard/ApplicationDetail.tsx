import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronDown, ExternalLink } from 'lucide-react';
import { dashboardApi, type JobApplication, type RoleContact } from '../../api/dashboardApi';
import { VcBadge } from './YcBadge';
import { RoleWorkspace, type WorkspaceHandle } from './RoleWorkspace';
import { ScoreBadge, StageCell, StatusPill } from './RoleBits';
import { statedSalary } from './cardText';
import { runAction, sectionOf, undoTracking, type Workspace } from './workspaceModel';
import { vcBacker } from './roleSignals';
import { ContactList } from './ContactList';
import { ReviewActions } from './ReviewActions';
import { RoleFormSection } from './RoleFormSection';
import { DuplicateChip } from './DuplicateChip';
import { ReturnChip } from './ReturnChip';
import { RoleHistory } from './RoleHistory';
import { RoleTags } from './RoleTags';
import { SkillMatch } from './SkillMatch';
import type { QueueOutletContext } from './queueContext';
import { BUCKET_BY_ID, STATUS_HELP, bucketOf, dropReasonLabel, isPostingDead } from './queueBuckets';
import { isDuplicate, savesNote, undoPatch, type ReviewPatch } from './reviewModel';
import { hasSkillRows } from './skillMatchModel';

const ENRICHMENT_SCORE_THRESHOLD = 80;

/** How long "Saved." stays up; longer when it carries an Undo, so there is time to reach it. */
const SAVE_NOTE_MS = 4000;
const UNDO_NOTE_MS = 8000;

/** What Undo puts back: the status or stage, and what the action wrote in the role's own tracking. */
interface Undo {
    patch: ReviewPatch | null;
    tracking?: { before: Workspace; after: Workspace };
}
type SaveNote = { kind: 'ok' | 'error'; text: string; undo?: Undo };

function CollapsibleSection({ title, text }: { title: string; text: string | null }) {
    const [open, setOpen] = useState(false);
    if (!text) return null;
    return (
        <div style={{ borderBottom: '1px solid var(--db-line)' }}>
            <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="w-full flex items-center justify-between" style={{ minHeight: 48 }}>
                <span className="db-body font-medium">{title}</span>
                <ChevronDown size={16} style={{ transform: open ? 'rotate(180deg)' : undefined, transition: 'transform 0.2s' }} />
            </button>
            {open && (
                <p className="db-body pb-4 whitespace-pre-wrap" style={{ color: 'var(--db-muted)', maxWidth: '72ch' }}>
                    {text}
                </p>
            )}
        </div>
    );
}

/** Keyed by the role id so every role starts from a clean slate (no state to reset by hand). */
export function ApplicationDetail() {
    const { applicationId } = useParams();
    if (!applicationId) return null;
    return <LoadedApplicationDetail key={applicationId} applicationId={applicationId} />;
}

function LoadedApplicationDetail({ applicationId }: { applicationId: string }) {
    const navigate = useNavigate();
    const queue = useOutletContext<QueueOutletContext | undefined>();
    const [application, setApplication] = useState<JobApplication | null>(null);
    const [notes, setNotes] = useState('');
    const [status, setStatus] = useState('');
    const [stage, setStage] = useState('');
    const [saving, setSaving] = useState(false);
    const [saveNote, setSaveNote] = useState<SaveNote | null>(null);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [error, setError] = useState(false);
    /** In a process, his log and notes come first; before that, the reasons to decide. Fixed on opening, so nothing jumps while he acts. */
    const [trackingFirst, setTrackingFirst] = useState(false);
    const workspace = useRef<WorkspaceHandle>(null);

    useEffect(() => {
        let cancelled = false;
        dashboardApi
            .getApplication(applicationId)
            .then((app) => {
                if (cancelled) return;
                setApplication(app);
                setNotes(app.notes);
                setStatus(app.status);
                setStage(app.application_stage);
                setTrackingFirst(sectionOf(app) === 'active');
            })
            .catch(() => {
                if (!cancelled) setError(true);
            });
        return () => {
            cancelled = true;
        };
    }, [applicationId]);

    useEffect(() => {
        if (saveNote?.kind !== 'ok') return;
        const timer = setTimeout(() => setSaveNote(null), saveNote.undo ? UNDO_NOTE_MS : SAVE_NOTE_MS);
        return () => clearTimeout(timer);
    }, [saveNote]);

    if (error) {
        return (
            <div className="p-6">
                <p style={{ color: 'var(--db-band-drop)' }}>Could not load this application.</p>
            </div>
        );
    }
    if (!application) {
        return (
            <div className="p-6 flex flex-col gap-3">
                <div className="dashboard-skeleton h-6 w-2/3" />
                <div className="dashboard-skeleton h-4 w-1/3" />
                <div className="dashboard-skeleton h-32" />
            </div>
        );
    }

    const current = application;
    const dirty = notes !== current.notes;
    const bucket = bucketOf(current);

    /**
     * Saves a change, then puts the server's copy into the queue's list so the
     * list on the left reflects the new status/stage straight away. `revert` undoes
     * the optimistic button change if the save fails. A status or stage change
     * offers Undo; `undoing` marks the save that is that Undo.
     */
    async function save(
        patch: ReviewPatch & { notes?: string },
        revert: () => void,
        { undoing = false }: { undoing?: boolean } = {},
    ) {
        const before = { status: current.status, stage: current.application_stage, duplicate: isDuplicate(current) };
        setSaving(true);
        setSaveNote(null);
        try {
            const updated = await dashboardApi.updateApplication(applicationId, patch);
            setApplication(updated);
            setStatus(updated.status);
            setStage(updated.application_stage);
            // Keep what was typed while the request ran: only a textarea still showing the saved text is reset.
            if (patch.notes !== undefined) setNotes((typed) => (typed === patch.notes ? updated.notes : typed));
            queue?.onApplicationChanged(updated);

            const next = bucketOf(updated);
            const moved = next !== bucketOf(current);
            const undo = undoing ? null : undoPatch(before, { status: updated.status, stage: updated.application_stage, duplicate: isDuplicate(updated) });
            setSaveNote({
                kind: 'ok',
                text: undoing
                    ? moved ? `Undone. Back in ${BUCKET_BY_ID[next].label}.` : 'Undone.'
                    : moved ? `Saved. Now in ${BUCKET_BY_ID[next].label}.` : 'Saved.',
                undo: undo ? { patch: undo } : undefined,
            });
        } catch {
            revert();
            setSaveNote({ kind: 'error', text: 'Could not save. Check your connection and try again.' });
        } finally {
            setSaving(false);
        }
    }

    function handleSaveNotes() {
        return save({ notes }, () => {});
    }

    /** A Reject / Approve / stage click. Notes typed but not saved yet go along, so the verdict and its reason land together. */
    function handleReviewChange(patch: ReviewPatch, { undoing = false }: { undoing?: boolean } = {}) {
        const previous = { status, stage };
        if (patch.status !== undefined) setStatus(patch.status);
        if (patch.stage !== undefined) setStage(patch.stage);
        return save(
            dirty && !undoing ? { ...patch, notes } : patch,
            () => {
                setStatus(previous.status);
                setStage(previous.stage);
            },
            { undoing },
        );
    }

    /** Status or stage (with any unsaved AI notes), then the role's own tracking. Leaves the screen on what the server kept. */
    async function saveStep(patch: ReviewPatch & { notes?: string }): Promise<JobApplication> {
        let updated: JobApplication | null = null;
        try {
            if (Object.keys(patch).length) updated = await dashboardApi.updateApplication(applicationId, patch);
            updated = await dashboardApi.saveWorkspace(applicationId, workspace.current!.latest());
            return updated;
        } finally {
            if (updated) {
                const saved = updated;
                setApplication(saved);
                setStatus(saved.status);
                setStage(saved.application_stage);
                if (patch.notes !== undefined) setNotes((typed) => (typed === patch.notes ? saved.notes : typed));
                queue?.onApplicationChanged(saved);
            }
        }
    }

    /** A step from the action bar: the same one the role's row offers in the table, plus Undo. */
    async function handleStep(action: string, value?: string) {
        const handle = workspace.current;
        if (!handle) return;
        const beforeState = { status: current.status, stage: current.application_stage, duplicate: isDuplicate(current) };
        const before = handle.take();
        const { patch, workspace: after } = runAction({ ...current, workspace: before }, action, value);
        handle.apply(after);
        setSaving(true);
        setSaveNote(null);
        try {
            const saved = await saveStep(dirty ? { ...patch, notes } : patch);
            const now = { status: saved.status, stage: saved.application_stage, duplicate: isDuplicate(saved) };
            const next = bucketOf(saved);
            setSaveNote({
                kind: 'ok',
                text: next !== bucket ? `Saved. Now in ${BUCKET_BY_ID[next].label}.` : 'Saved.',
                undo: { patch: undoPatch(beforeState, now), tracking: { before, after } },
            });
        } catch {
            handle.apply(undoTracking(handle.latest(), before, after));
            setSaveNote({ kind: 'error', text: 'Could not save. Check your connection and try again.' });
        } finally {
            setSaving(false);
        }
    }

    async function handleUndo({ patch, tracking }: Undo) {
        const handle = workspace.current;
        if (!tracking || !handle) {
            if (patch) await handleReviewChange(patch, { undoing: true });
            return;
        }
        setSaving(true);
        setSaveNote(null);
        const undone = handle.take();
        handle.apply(undoTracking(undone, tracking.before, tracking.after));
        try {
            const saved = await saveStep(patch ?? {});
            setSaveNote({ kind: 'ok', text: `Undone. Back in ${BUCKET_BY_ID[bucketOf(saved)].label}.` });
        } catch {
            handle.apply(undone);
            setSaveNote({ kind: 'error', text: 'Could not undo. Check your connection and try again.' });
        } finally {
            setSaving(false);
        }
    }

    /** One posting was merged into the wrong role: it becomes a role of its own, in the queue. */
    async function handleSplit(postingId: string) {
        const { original, created } = await dashboardApi.splitPosting(applicationId, postingId);
        setApplication(original);
        queue?.onApplicationChanged(original);
        queue?.onApplicationAdded?.(created);
        setSaveNote({ kind: 'ok', text: 'Split. The posting is now its own role in To review.' });
    }

    async function handleDelete() {
        await dashboardApi.archiveApplication(applicationId);
        queue?.onApplicationRemoved(applicationId);
        navigate('/dashboard');
    }

    const cutReason = dropReasonLabel(current.drop_reason);
    // Once he has applied, the stage says more than the verdict does ("You have an offer.").
    const duplicate = status === 'Rejected' && isDuplicate(current);
    const idleHelp = duplicate
        ? 'Rejected because it repeats another role. The search agent does not count it against the lines that found it.'
        : stage === 'Not applied'
          ? STATUS_HELP[status]
          : BUCKET_BY_ID[bucket].hint;

    const inPanel = queue?.inPanel ?? false;
    const pay = statedSalary(current.salary_text);
    // The pay line already says it.
    const tags = (current.tags ?? []).filter((t) => t !== 'salary_unknown');
    const backer = vcBacker(current);

    const tracking = (
        <RoleWorkspace
            key="tracking"
            ref={workspace}
            app={current}
            roles={queue?.roles ?? []}
            onSaved={(updated) => {
                setApplication(updated);
                setStatus(updated.status);
                setStage(updated.application_stage);
                queue?.onApplicationChanged(updated);
            }}
        />
    );

    const evidence = (
        <div key="evidence" className="db-stack">
            {(current.why_apply || current.why_not) && (
                <section className="db-fit" aria-label="Fit">
                    {current.why_apply && (
                        <div style={{ '--fit': 'var(--db-score-high)' } as CSSProperties}>
                            <h2 className="db-heading">Why apply</h2>
                            <p className="db-body mt-1">{current.why_apply}</p>
                        </div>
                    )}
                    {current.why_not && (
                        <div style={{ '--fit': 'var(--db-band-drop)' } as CSSProperties}>
                            <h2 className="db-heading">Why not</h2>
                            <p className="db-body mt-1">{current.why_not}</p>
                        </div>
                    )}
                </section>
            )}

            {hasSkillRows(current.skill_match) && <SkillMatch data={current.skill_match} />}

            {(current.considerations || current.eligibility_text || current.requirements_excerpt || current.discovery_queries?.length > 0) && (
                <section>
                    <h2 className="db-heading">From the posting</h2>
                    <CollapsibleSection title="Considerations" text={current.considerations} />
                    <CollapsibleSection title="Eligibility" text={current.eligibility_text} />
                    <CollapsibleSection title="Requirements" text={current.requirements_excerpt} />
                    <CollapsibleSection title="Found by search lines" text={current.discovery_queries?.join('\n') || null} />
                </section>
            )}

            {current.score !== null && current.score >= ENRICHMENT_SCORE_THRESHOLD && (
                <>
                    <ContactList
                        applicationId={current.id}
                        contacts={current.contacts}
                        onUpdated={(contacts: RoleContact[]) => setApplication((prev) => (prev ? { ...prev, contacts } : prev))}
                    />
                    <RoleFormSection form={current.application_form} />
                </>
            )}
        </div>
    );

    return (
        <div className="flex flex-col min-h-full w-full">
            {!inPanel && (
                <div className="px-4 pt-4 lg:hidden">
                    <button onClick={() => navigate('/dashboard')} className="db-btn db-btn--quiet" style={{ marginLeft: -12 }}>
                        <ArrowLeft size={16} /> Queue
                    </button>
                </div>
            )}

            <div className={`flex-1 px-4 sm:px-6 pt-4 sm:pt-6 ${inPanel ? 'pb-8' : 'pb-48 lg:pb-8'}`}>
                <header className="flex items-start gap-4">
                    <ScoreBadge score={current.score} large />
                    <div className={`flex-1 min-w-0 ${inPanel ? 'pr-12' : ''}`}>
                        <h1 className="db-page-title">{current.company}</h1>
                        <p className="db-lead" style={{ color: 'var(--db-muted)' }}>{current.title}</p>
                    </div>
                </header>

                <div className="mt-4 flex items-center gap-x-4 gap-y-2 flex-wrap db-body">
                    <StatusPill app={current} />
                    <StageCell app={current} />
                    {duplicate && <DuplicateChip />}
                    {isPostingDead(current) && bucket !== 'no_longer_open' && <span className="db-tag">Posting closed</span>}
                    {backer && <VcBadge backer={backer} />}
                    <ReturnChip application={current} />
                    <RoleTags tags={tags} inline />
                </div>

                <div className="mt-4 flex items-center justify-between gap-4 flex-wrap">
                    <p className="db-body flex flex-wrap gap-x-4 gap-y-1">
                        {pay ? <span className="font-semibold">{pay}</span> : <span style={{ color: 'var(--db-faint)' }}>Pay not listed</span>}
                        {[current.location_text, current.work_mode, current.employment_type]
                            .filter((v, i, all) => v && !(i === 1 && all[0]?.toLowerCase().includes(v.toLowerCase())))
                            .map((v) => <span key={v} style={{ color: 'var(--db-muted)' }}>{v}</span>)}
                    </p>
                    {current.jd_url && (
                        <a href={current.jd_url} target="_blank" rel="noreferrer" className="db-btn shrink-0">
                            Open posting <ExternalLink size={16} />
                        </a>
                    )}
                </div>

                <div className="db-stack mt-8">
                    {(bucket === 'didnt_pass' || bucket === 'dropped') && (
                        <section className="p-4 rounded-xl db-body" style={{ background: 'var(--db-surface)' }}>
                            <h2 className="db-heading">
                                {bucket === 'didnt_pass'
                                    ? `Didn't pass: scored ${current.score ?? '?'}, under the pass bar`
                                    : `Cut by a rule${cutReason ? `: ${cutReason}` : ''}`}
                            </h2>
                            <p className="mt-1" style={{ color: 'var(--db-muted)' }}>
                                {bucket === 'didnt_pass'
                                    ? 'The search agent kept it so you can re-check the score and the reasons below.'
                                    : 'The search agent dropped it after reading the posting. It is kept so you can audit the rules.'}{' '}
                                <Link to="/dashboard/rules" className="underline" style={{ color: 'var(--db-accent)' }}>
                                    See the bar and the rules
                                </Link>
                            </p>
                        </section>
                    )}

                    <RoleHistory application={current} onSplit={handleSplit} />

                    {trackingFirst ? [tracking, evidence] : [evidence, tracking]}

                    <section>
                        <h2 className="db-heading">
                            <label htmlFor="role-notes">Notes for the AI</label>
                        </h2>
                        <p id="role-notes-help" className="db-meta" style={{ color: 'var(--db-muted)' }}>
                            Why you approved or rejected this role. The search agent reads it before its next search.
                        </p>
                        <textarea
                            id="role-notes"
                            aria-describedby="role-notes-help"
                            placeholder="e.g. Rejected: needs 5+ years of AWS"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            onKeyDown={(e) => {
                                // Enter saves the note; Shift+Enter is a new line.
                                if (!savesNote({ key: e.key, shiftKey: e.shiftKey, altKey: e.altKey, isComposing: e.nativeEvent.isComposing })) return;
                                e.preventDefault();
                                if (dirty && !saving) void handleSaveNotes();
                            }}
                            rows={3}
                            className="w-full mt-2 p-4 rounded-xl db-body resize-none"
                        />
                        <div className="flex items-center justify-between gap-4 mt-2">
                            <span className="db-meta" style={{ color: 'var(--db-faint)' }}>
                                {dirty ? 'Not saved yet. Enter saves it, and so does any step below.' : 'Enter saves, Shift+Enter adds a line.'}
                            </span>
                            <button onClick={handleSaveNotes} disabled={!dirty || saving} className="db-btn shrink-0">
                                Save note
                            </button>
                        </div>
                    </section>
                </div>
            </div>

            <div
                className={`${inPanel ? 'sticky bottom-0' : 'fixed bottom-20 inset-x-0 lg:sticky lg:bottom-0 lg:inset-x-auto'} z-10 px-4 sm:px-6 py-4 flex flex-col gap-2`}
                style={{ background: 'var(--db-surface)', borderTop: '1px solid var(--db-border)' }}
            >
                <ReviewActions
                    app={current}
                    state={{ status, stage, duplicate }}
                    saving={saving}
                    onRun={handleStep}
                    onChange={(patch) => void handleReviewChange(patch)}
                    onDelete={() => setConfirmDelete(true)}
                />
                <div className="flex items-center gap-4" style={{ minHeight: 16 }}>
                    <p
                        role="status"
                        aria-live="polite"
                        className="min-w-0 db-meta"
                        style={{
                            color: saving || !saveNote ? 'var(--db-muted)' : saveNote.kind === 'error' ? 'var(--db-band-drop)' : 'var(--db-band-good)',
                        }}
                    >
                        {saving ? 'Saving…' : (saveNote?.text ?? idleHelp)}
                    </p>
                    {!saving && saveNote?.undo && (
                        <button
                            onClick={() => saveNote.undo && void handleUndo(saveNote.undo)}
                            // Padding cancelled by negative margins: a finger-sized target that does not grow the bar when it appears.
                            className="shrink-0 px-2 py-2 -my-2 db-meta font-medium underline"
                            style={{ color: 'var(--db-accent)', minHeight: 0 }}
                        >
                            Undo
                        </button>
                    )}
                </div>
            </div>

            {confirmDelete && (
                <div className="fixed inset-0 z-40 flex items-center justify-center px-6">
                    <div className="absolute inset-0 bg-black/50" onClick={() => setConfirmDelete(false)} />
                    <div
                        className="relative w-full max-w-sm rounded-2xl p-5 flex flex-col gap-4"
                        style={{ background: 'var(--db-surface)', border: '1px solid var(--db-border)' }}
                    >
                        <p>Delete this application? It's kept for history but removed from the queue.</p>
                        <div className="flex gap-2">
                            <button onClick={() => setConfirmDelete(false)} className="db-btn db-btn--lg flex-1">
                                Cancel
                            </button>
                            <button
                                onClick={handleDelete}
                                className="db-btn db-btn--lg flex-1"
                                style={{ background: 'var(--db-band-drop)', color: '#0b0e14' }}
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
