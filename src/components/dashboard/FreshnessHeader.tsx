export function FreshnessHeader({ label }: { label: string }) {
    return (
        <div
            className="sticky top-0 z-10 px-4 pt-4 pb-2 db-meta font-semibold backdrop-blur"
            style={{ background: 'color-mix(in srgb, var(--db-bg) 85%, transparent)', color: 'var(--db-muted)' }}
        >
            {label}
        </div>
    );
}
