import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { VisualLessons } from '@/components/dashboard/knowledge/visual/engine/mount.js';

/** The nearest ancestor that scrolls: the dashboard scrolls inside a div, not the window. */
function scrollParent(element: HTMLElement): HTMLElement | null {
    let node = element.parentElement;
    while (node && !/auto|scroll/.test(getComputedStyle(node).overflowY)) node = node.parentElement;
    return node;
}

/**
 * The visual lessons: a drawn building, a reading path, animated lessons and recall cards. The
 * engine is plain JavaScript drawn inside a shadow root, so its styles and the dashboard's cannot
 * affect each other, and it is only downloaded when this page opens.
 */
export function VisualKnowledge({ id }: { id: string }) {
    const host = useRef<HTMLDivElement>(null);
    const [lessons, setLessons] = useState<VisualLessons | null>(null);
    const [failed, setFailed] = useState(false);
    const navigate = useNavigate();
    const go = useRef(navigate);

    useEffect(() => {
        go.current = navigate;
    }, [navigate]);

    useEffect(() => {
        const element = host.current;
        if (!element) return;
        let active = true;
        let mounted: VisualLessons | null = null;
        import('@/components/dashboard/knowledge/visual/engine/mount.js')
            .then(({ mount }) => {
                if (!active) return;
                const root = element.shadowRoot ?? element.attachShadow({ mode: 'open' });
                mounted = mount(root, {
                    navigate: (path) => go.current(path),
                    toTop: () => scrollParent(element)?.scrollTo(0, 0),
                });
                setLessons(mounted);
            })
            .catch(() => {
                if (active) setFailed(true);
            });
        return () => {
            active = false;
            mounted?.destroy();
            setLessons(null);
        };
    }, []);

    useEffect(() => {
        lessons?.open(id);
    }, [lessons, id]);

    return (
        <>
            {failed && (
                <div className="k-shell">
                    <div className="k-notice">
                        <p>Could not load the lessons. Check the connection and reload the page.</p>
                    </div>
                </div>
            )}
            {!lessons && !failed && (
                <div className="k-shell" aria-busy="true" aria-label="Loading the lessons">
                    <div className="dashboard-skeleton" style={{ height: 320 }} />
                </div>
            )}
            <div ref={host} />
        </>
    );
}
