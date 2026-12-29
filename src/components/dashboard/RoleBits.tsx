import { useState } from 'react';
import { dashboardApi, type JobApplication } from '../../api/dashboardApi';
import { scoreColorVar } from './dashboardTokens';
import {
    CVS,
    OUTCOMES,
    SKIP_REASONS,
    WS_STAGES,
    actionsFor,
    runAction,
    stageReached,
    statusOf,
    type ActionMenu,
    type Source,
    type StatusTone,
    type Workspace,
} from './workspaceModel';

const TONE: Record<StatusTone, string> = {
    review: 'var(--db-accent)',
    flag: 'var(--db-band-flag)',
    apply: 'var(--db-wait)',
    active: 'var(--db-score-high)',
    hold: 'var(--db-faint)',
    closed: 'var(--db-faint)',
};

export function StatusPill({ app }: { app: JobApplication }) {
    const s = statusOf(app);
    return (
        <span className="inline-flex items-center gap-2 db-body font-medium whitespace-nowrap" style={{ color: s.tone === 'closed' ? 'var(--db-muted)' : 'var(--db-text)' }}>
            <i className="w-2 h-2 rounded-full inline-block shrink-0" style={{ background: TONE[s.tone] }} aria-hidden />
            {s.label}
        </span>
    );
}

/** The fit score. The strongest tier is solid, so the eye lands there first; the rest step down. */
export function ScoreBadge({ score, large = false }: { score: number | null; large?: boolean }) {
    if (score === null) return null;
    const color = scoreColorVar(score);
    const style =
        score >= 90
            ? { background: color, color: '#0b0e14' }
            : { color, background: score >= 82 ? `color-mix(in srgb, ${color} 16%, transparent)` : 'var(--db-surface-2)' };
    return (
        <span className={`db-score${large ? ' db-score--lg' : ''}`} style={style} title={`Score ${score}`}>
            {score}
        </span>
    );
}

export function fmtDay(iso: string | null | undefined): string {
    if (!iso) return '';
    const [, m, d] = iso.slice(0, 10).split('-');
    return d && m ? `${d}/${m}` : iso;
}

/** How far the process got: seven steps, the reached ones filled. Nothing before he applies. */
export function StageCell({ app }: { app: JobApplication }) {
    const r = stageReached(app);
    if (!r) return null;
    return (
        <span className="inline-flex items-center gap-2 db-meta whitespace-nowrap" style={{ color: 'var(--db-muted)' }}>
            <span className="inline-flex gap-0.5" aria-hidden>
                {WS_STAGES.map((s, i) => (
                    <i key={s} className="w-2 h-1 rounded-sm inline-block" style={{ background: i <= r.index ? 'var(--db-score-high)' : 'var(--db-surface-3)' }} />
                ))}
            </span>
            {r.stage}
            {r.date && <span style={{ color: 'var(--db-faint)' }}>{fmtDay(r.date)}</span>}
        </span>
    );
}

/** Who wrote an entry. Only named for the agents: an unmarked entry is his own. */
export function SrcBadge({ src }: { src: Source }) {
    if (src === 'you') return null;
    return (
        <span className="inline-block px-1 rounded db-meta font-medium mr-1" style={{ background: 'var(--db-surface-2)', color: 'var(--db-muted)' }}>
            {src}
        </span>
    );
}

/** Run one row action: the status/stage patch (if any), then the workspace. Returns the saved role. */
export async function applyRowAction(app: JobApplication, action: string, value?: string): Promise<JobApplication> {
    const { patch, workspace } = runAction(app, action, value);
    if (Object.keys(patch).length) await dashboardApi.updateApplication(app.id, patch);
    return dashboardApi.saveWorkspace(app.id, workspace);
}

export async function saveWorkspace(app: JobApplication, workspace: Workspace): Promise<JobApplication> {
    return dashboardApi.saveWorkspace(app.id, workspace);
}

const MENU_OPTIONS: Record<Exclude<ActionMenu, null>, { prompt: string; options: ReadonlyArray<string>; action: string }> = {
    skip: { prompt: 'Why reject?', options: SKIP_REASONS, action: 'skip' },
    close: { prompt: 'How did it end?', options: OUTCOMES, action: 'close' },
    cv: { prompt: 'Which CV?', options: CVS, action: 'applied' },
};

/**
 * The steps a role can take from its current state, next step first. Same words and same colors
 * in the table and in the drawer; an action that needs an answer asks it in place.
 */
export function ActionButtons({
    app,
    busy,
    onRun,
    large = false,
}: {
    app: JobApplication;
    busy: boolean;
    onRun: (action: string, value?: string) => Promise<unknown>;
    large?: boolean;
}) {
    const [menu, setMenu] = useState<ActionMenu>(null);
    const size = large ? 'db-btn--lg' : '';

    if (menu) {
        const m = MENU_OPTIONS[menu];
        return (
            <div className="flex gap-2 flex-wrap items-center justify-start" role="group" aria-label={m.prompt}>
                <span className="db-body" style={{ color: 'var(--db-muted)' }}>{m.prompt}</span>
                {m.options.map((o) => (
                    <button key={o} disabled={busy} className={`db-btn ${size}`} onClick={() => void onRun(m.action, o).then(() => setMenu(null))}>
                        {menu === 'cv' ? `${o} CV` : o}
                    </button>
                ))}
                <button className={`db-btn db-btn--quiet ${size}`} onClick={() => setMenu(null)}>Cancel</button>
            </div>
        );
    }
    const kind = (a: { id: string; primary?: boolean }) =>
        a.primary ? (large ? 'db-btn--primary' : 'db-btn--primary-soft') : a.id === 'skip' ? 'db-btn--danger' : large ? '' : 'db-btn--quiet';
    return (
        <div className={`flex gap-2 items-center ${large ? 'flex-wrap' : ''}`}>
            {actionsFor(app).map((a) => (
                <button key={a.id} disabled={busy} className={`db-btn ${kind(a)} ${size}`} onClick={() => (a.menu ? setMenu(a.menu) : void onRun(a.id))}>
                    {a.label}
                </button>
            ))}
        </div>
    );
}

/** The actions on a table row, which save on their own. */
export function RowActions({ app, onSaved }: { app: JobApplication; onSaved: (a: JobApplication) => void }) {
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);

    async function run(action: string, value?: string) {
        setBusy(true);
        setFailed(false);
        try {
            onSaved(await applyRowAction(app, action, value));
        } catch {
            setFailed(true);
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
            <ActionButtons app={app} busy={busy} onRun={run} />
            {failed && <span className="db-meta" style={{ color: 'var(--db-band-drop)' }}>Not saved</span>}
        </div>
    );
}
