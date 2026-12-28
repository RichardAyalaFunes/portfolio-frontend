import { useState } from 'react';
import { dashboardApi, type JobApplication } from '../../api/dashboardApi';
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
    apply: 'var(--db-score-mid)',
    active: 'var(--db-score-high)',
    hold: 'var(--db-band-flag)',
    closed: 'var(--db-muted)',
};

export function StatusPill({ app }: { app: JobApplication }) {
    const s = statusOf(app);
    return (
        <span
            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap"
            style={{ background: 'var(--db-surface-2)', color: 'var(--db-text)' }}
        >
            <i className="w-2 h-2 rounded-full inline-block" style={{ background: TONE[s.tone] }} />
            {s.label}
        </span>
    );
}

export function fmtDay(iso: string | null | undefined): string {
    if (!iso) return '';
    const [, m, d] = iso.slice(0, 10).split('-');
    return d && m ? `${d}/${m}` : iso;
}

export function StageCell({ app }: { app: JobApplication }) {
    const r = stageReached(app);
    if (!r) return <span className="text-xs" style={{ color: 'var(--db-muted)' }}>Not applied</span>;
    return (
        <span className="inline-flex items-center gap-2 text-sm whitespace-nowrap">
            <span className="inline-flex gap-0.5" aria-hidden>
                {WS_STAGES.map((s, i) => (
                    <i
                        key={s}
                        className="w-2 h-2 rounded-sm inline-block"
                        style={{ background: i <= r.index ? 'var(--db-score-high)' : 'var(--db-surface-2)' }}
                    />
                ))}
            </span>
            {r.stage}
            {r.date && <span className="text-xs" style={{ color: 'var(--db-muted)' }}>{fmtDay(r.date)}</span>}
        </span>
    );
}

const SRC_COLOR: Record<Source, string> = {
    you: 'var(--db-surface-2)',
    Claude: 'var(--db-score-top)',
    Codex: 'var(--db-band-flag)',
    Search: 'var(--db-score-mid)',
};

export function SrcBadge({ src }: { src: Source }) {
    return (
        <span
            className="inline-block px-1.5 rounded text-[10px] font-bold mr-1 align-middle"
            style={{ background: SRC_COLOR[src] ?? SRC_COLOR.you, color: src === 'you' ? 'var(--db-muted)' : '#0f1115' }}
        >
            {src === 'you' ? 'You' : src}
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
    skip: { prompt: 'Why skip?', options: SKIP_REASONS, action: 'skip' },
    close: { prompt: 'How did it end?', options: OUTCOMES, action: 'close' },
    cv: { prompt: 'Which CV?', options: CVS, action: 'applied' },
};

/** The one-click actions for a role's current state; a menu action asks one question inline. */
export function RowActions({ app, onSaved }: { app: JobApplication; onSaved: (a: JobApplication) => void }) {
    const [menu, setMenu] = useState<ActionMenu>(null);
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);

    async function run(action: string, value?: string) {
        setBusy(true);
        setFailed(false);
        try {
            onSaved(await applyRowAction(app, action, value));
            setMenu(null);
        } catch {
            setFailed(true);
        } finally {
            setBusy(false);
        }
    }

    const btn = (primary = false) =>
        ({
            minHeight: 30,
            padding: '3px 10px',
            borderRadius: 8,
            fontSize: 12,
            fontWeight: 600,
            whiteSpace: 'nowrap',
            background: primary ? 'var(--db-text)' : 'var(--db-surface-2)',
            color: primary ? 'var(--db-bg)' : 'var(--db-text)',
            border: '1px solid var(--db-border)',
            opacity: busy ? 0.6 : 1,
        }) as const;

    const stop = (e: React.MouseEvent) => e.stopPropagation();

    if (menu) {
        const m = MENU_OPTIONS[menu];
        return (
            <div className="flex gap-1 flex-wrap items-center" onClick={stop}>
                <span className="text-xs mr-1" style={{ color: 'var(--db-muted)' }}>{m.prompt}</span>
                {m.options.map((o) => (
                    <button key={o} disabled={busy} style={btn()} onClick={() => run(m.action, o)}>
                        {menu === 'cv' ? `${o} CV` : o}
                    </button>
                ))}
                <button style={{ ...btn(), background: 'transparent' }} onClick={() => setMenu(null)}>Cancel</button>
            </div>
        );
    }
    return (
        <div className="flex gap-1 flex-wrap items-center" onClick={stop}>
            {actionsFor(app).map((a) => (
                <button key={a.id} disabled={busy} style={btn(a.primary)} onClick={() => (a.menu ? setMenu(a.menu) : run(a.id))}>
                    {a.label}
                </button>
            ))}
            {failed && <span className="text-xs" style={{ color: 'var(--db-band-drop)' }}>Not saved</span>}
        </div>
    );
}
