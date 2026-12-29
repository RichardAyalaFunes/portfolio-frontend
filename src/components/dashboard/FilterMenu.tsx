import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface FilterMenuOption {
    id: string;
    label: string;
    count: number;
    /** Muted line under the label: what lands in this option and why. */
    hint?: string;
    /** Color of the small dot before the label. */
    color?: string;
}

export interface FilterMenuGroup {
    id: string;
    heading?: string;
    options: FilterMenuOption[];
}

interface FilterMenuProps {
    ariaLabel: string;
    /** Button text. */
    label: string;
    /** Highlight the button: its selection is what the list shows. */
    active: boolean;
    groups: FilterMenuGroup[];
    selected: ReadonlyArray<string>;
    onToggle: (id: string) => void;
    onClear: () => void;
}

/**
 * A checkbox dropdown: pick any number of options; picking none means "all".
 * On phones the panel hangs from the nearest positioned parent, so it stays on screen.
 */
export function FilterMenu({ ariaLabel, label, active, groups, selected, onToggle, onClear }: FilterMenuProps) {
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

    return (
        <div className="sm:relative" ref={rootRef}>
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                // The name starts with the visible text, so voice control ("click All stages") and screen readers get the selection too.
                aria-label={`${label}, ${ariaLabel}`}
                aria-expanded={open}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap"
                style={{
                    minHeight: 32,
                    background: active ? 'var(--db-text)' : 'var(--db-surface-2)',
                    color: active ? 'var(--db-bg)' : 'var(--db-text)',
                    border: `1px solid ${active ? 'var(--db-text)' : 'var(--db-border)'}`,
                }}
            >
                {label}
                <ChevronDown size={14} style={{ transform: open ? 'rotate(180deg)' : undefined, transition: 'transform 0.2s' }} />
            </button>

            {open && (
                <div
                    role="group"
                    aria-label={ariaLabel}
                    className="absolute left-0 top-full mt-1 z-20 rounded-xl overflow-y-auto max-h-[70vh] flex flex-col w-[min(340px,calc(100vw-2rem))]"
                    style={{ background: 'var(--db-surface)', border: '1px solid var(--db-border)' }}
                >
                    {selected.length > 0 && (
                        <button
                            type="button"
                            onClick={onClear}
                            className="shrink-0 text-left px-3 py-2 text-xs"
                            style={{ color: 'var(--db-accent)', borderBottom: '1px solid var(--db-border)', minHeight: 0 }}
                        >
                            Clear selection (show all)
                        </button>
                    )}
                    {groups.map((group) => (
                        <div key={group.id}>
                            {group.heading && (
                                <p
                                    className="px-3 pt-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wide"
                                    style={{ color: 'var(--db-muted)' }}
                                >
                                    {group.heading}
                                </p>
                            )}
                            {group.options.map((option) => (
                                <label key={option.id} className="flex items-start gap-2.5 px-3 py-2 text-sm cursor-pointer">
                                    <input
                                        type="checkbox"
                                        className="mt-1"
                                        checked={selected.includes(option.id)}
                                        onChange={() => onToggle(option.id)}
                                    />
                                    <span className="flex-1 min-w-0">
                                        <span className="flex items-center gap-1.5">
                                            {option.color && (
                                                <span
                                                    aria-hidden
                                                    className="inline-block w-2 h-2 rounded-full shrink-0"
                                                    style={{ background: option.color }}
                                                />
                                            )}
                                            <span>{option.label}</span>
                                        </span>
                                        {option.hint && (
                                            <span className="block text-[11px] leading-snug" style={{ color: 'var(--db-muted)' }}>
                                                {option.hint}
                                            </span>
                                        )}
                                    </span>
                                    <span className="text-xs tabular-nums mt-0.5" style={{ color: 'var(--db-muted)' }}>
                                        {option.count}
                                    </span>
                                </label>
                            ))}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
