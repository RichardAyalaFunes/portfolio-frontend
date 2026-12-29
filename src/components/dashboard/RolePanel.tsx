import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { DEFAULT_ROLE_PANEL_WIDTH, MIN_ROLE_PANEL_WIDTH, ROLE_PANEL_GAP, clampRolePanelWidth, loadRolePanelWidth, saveRolePanelWidth } from './drawerWidth';

const KEY_STEP = 40;

/**
 * The role page that slides over the table. On desktop its left edge drags to resize it
 * (arrow keys work too, double-click resets) and the width is remembered. Full width on a phone.
 */
export function RolePanel({ onClose, children }: { onClose: () => void; children: ReactNode }) {
    const [chosen, setChosen] = useState(() => loadRolePanelWidth());
    const [viewport, setViewport] = useState(() => window.innerWidth);
    const [dragging, setDragging] = useState(false);
    /** Distance from the pointer to the panel's edge when the drag began, so the edge does not jump. */
    const grab = useRef(0);
    const width = clampRolePanelWidth(chosen, viewport);

    useEffect(() => {
        const onResize = () => setViewport(window.innerWidth);
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    function resize(next: number) {
        const clamped = clampRolePanelWidth(next, window.innerWidth);
        setChosen(clamped);
        saveRolePanelWidth(clamped);
    }
    function onPointerDown(e: PointerEvent<HTMLDivElement>) {
        if (e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        grab.current = window.innerWidth - e.clientX - width;
        setDragging(true);
    }
    function onPointerMove(e: PointerEvent<HTMLDivElement>) {
        if (dragging) resize(window.innerWidth - e.clientX - grab.current);
    }
    function onKeyDown(e: KeyboardEvent) {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        resize(width + (e.key === 'ArrowLeft' ? KEY_STEP : -KEY_STEP));
    }

    return (
        <>
            <div className="fixed inset-0 z-40" style={{ background: '#0008' }} onClick={onClose} />
            <div className="role-panel" style={{ '--role-panel-w': `${width}px` } as CSSProperties}>
                <div
                    role="separator"
                    aria-orientation="vertical"
                    aria-label="Resize role panel"
                    aria-valuemin={MIN_ROLE_PANEL_WIDTH}
                    aria-valuemax={Math.max(MIN_ROLE_PANEL_WIDTH, viewport - ROLE_PANEL_GAP)}
                    aria-valuenow={width}
                    tabIndex={0}
                    title="Drag to resize, double-click to reset"
                    className="role-panel-handle"
                    data-dragging={dragging || undefined}
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={() => setDragging(false)}
                    onPointerCancel={() => setDragging(false)}
                    onDoubleClick={() => resize(DEFAULT_ROLE_PANEL_WIDTH)}
                    onKeyDown={onKeyDown}
                />
                <aside className="h-full overflow-y-auto" aria-label="Role page">
                    <div className="flex justify-end px-4 pt-3">
                        <button onClick={onClose} className="text-sm px-3 rounded-lg" style={{ minHeight: 32, background: 'var(--db-surface-2)' }}>
                            Close
                        </button>
                    </div>
                    {children}
                </aside>
            </div>
        </>
    );
}
