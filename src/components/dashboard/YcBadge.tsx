/** Badge for a VC-backed role (YC, Sequoia, a16z...): the highest-priority signal on a card. */
export function VcBadge({ backer }: { backer: string }) {
    return (
        <span
            className="db-tag font-semibold"
            style={{ color: 'var(--db-vc)', background: 'color-mix(in srgb, var(--db-vc) 16%, transparent)' }}
            title={`Venture-backed: ${backer}`}
        >
            ★ {backer === 'VC' ? 'VC-backed' : backer}
        </span>
    );
}
