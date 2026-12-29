import { useEffect, useRef, useState } from 'react';
import { Check, MoreHorizontal, Trash2 } from 'lucide-react';
import type { JobApplication } from '../../api/dashboardApi';
import { statusLabel } from './queueBuckets';
import { ActionButtons } from './RoleBits';
import { DUPLICATE_PATCH, STAGES, STATUSES, stagePatch, type ReviewPatch, type ReviewState } from './reviewModel';

/** The menu value for the Duplicate choice; it is a rejection with a reason, not a status of its own. */
const DUPLICATE_OPTION = 'Duplicate';

interface ReviewActionsProps {
    app: JobApplication;
    state: ReviewState;
    saving: boolean;
    onRun: (action: string, value?: string) => Promise<unknown>;
    onChange: (patch: ReviewPatch) => void;
    onDelete: () => void;
}

/**
 * The drawer's action bar: the same next step and alternatives as the role's row in the table,
 * and one menu for the corrections (any status, any stage, delete).
 */
export function ReviewActions({ app, state, saving, onRun, onChange, onDelete }: ReviewActionsProps) {
    return (
        <div className="flex items-start gap-2">
            <div className="flex-1 min-w-0">
                <ActionButtons key={`${app.status}/${app.application_stage}`} app={app} busy={saving} onRun={onRun} large />
            </div>
            <MoreMenu
                disabled={saving}
                onDelete={onDelete}
                groups={[
                    {
                        heading: 'Set status',
                        options: [...STATUSES.map((s) => ({ value: s, label: statusLabel(s) })), { value: DUPLICATE_OPTION, label: 'Duplicate', hint: 'Rejected: it repeats another role' }],
                        current: state.duplicate ? DUPLICATE_OPTION : state.status,
                        onPick: (s) => onChange(s === DUPLICATE_OPTION ? DUPLICATE_PATCH : { status: s }),
                    },
                    {
                        heading: 'Set stage',
                        options: STAGES.map((s) => ({ value: s, label: s, hint: stagePatch(state, s).status ? 'Also marks it Approved' : undefined })),
                        current: state.stage,
                        onPick: (s) => onChange(stagePatch(state, s)),
                    },
                ]}
            />
        </div>
    );
}

interface MenuGroup {
    heading: string;
    options: Array<{ value: string; label: string; hint?: string }>;
    current: string;
    onPick: (value: string) => void;
}

/** The ⋯ button: every value, the current one ticked. Opens upward because it lives in a bottom bar. */
function MoreMenu({ groups, disabled, onDelete }: { groups: MenuGroup[]; disabled: boolean; onDelete: () => void }) {
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        function handlePointerDown(e: MouseEvent) {
            if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
        }
        function handleKeyDown(e: KeyboardEvent) {
            if (e.key === 'Escape') setOpen(false);
        }
        document.addEventListener('mousedown', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [open]);

    const item = 'w-full flex items-center gap-2 px-4 py-2 db-body text-left hover:bg-[var(--db-surface-2)]';
    return (
        <div className="relative shrink-0" ref={rootRef}>
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                disabled={disabled}
                aria-label="More actions"
                title="Change status or stage, delete"
                aria-haspopup="menu"
                aria-expanded={open}
                className="db-btn db-btn--quiet db-btn--icon db-btn--lg"
            >
                <MoreHorizontal size={16} />
            </button>

            {open && (
                <div
                    role="menu"
                    aria-label="More actions"
                    className="absolute right-0 bottom-full mb-2 z-30 w-64 max-h-[calc(100vh-128px)] overflow-y-auto rounded-xl py-2 shadow-lg"
                    style={{ background: 'var(--db-surface)', border: '1px solid var(--db-border)' }}
                >
                    {groups.map((group) => (
                        <div key={group.heading} role="group" aria-label={group.heading} className="pb-2 mb-2" style={{ borderBottom: '1px solid var(--db-border)' }}>
                            <p className="px-4 py-1 db-meta" style={{ color: 'var(--db-faint)' }}>{group.heading}</p>
                            {group.options.map((option) => {
                                const selected = option.value === group.current;
                                return (
                                    <button
                                        key={option.value}
                                        type="button"
                                        role="menuitemradio"
                                        aria-checked={selected}
                                        onClick={() => {
                                            setOpen(false);
                                            if (!selected) group.onPick(option.value);
                                        }}
                                        className={item}
                                        style={{ minHeight: 32 }}
                                    >
                                        <span className="flex-1 min-w-0">
                                            <span className="block">{option.label}</span>
                                            {option.hint && !selected && <span className="block db-meta" style={{ color: 'var(--db-faint)' }}>{option.hint}</span>}
                                        </span>
                                        {selected && <Check size={16} className="shrink-0" style={{ color: 'var(--db-accent)' }} />}
                                    </button>
                                );
                            })}
                        </div>
                    ))}
                    <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                            setOpen(false);
                            onDelete();
                        }}
                        className={item}
                        style={{ minHeight: 32, color: 'var(--db-band-drop)' }}
                    >
                        <Trash2 size={16} /> Delete role
                    </button>
                </div>
            )}
        </div>
    );
}
