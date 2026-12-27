/** Filled badge for a VC-backed role (YC, Sequoia, a16z...): the highest-priority signal on a card. */
export function VcBadge({ backer }: { backer: string }) {
    return (
        <span
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wide whitespace-nowrap"
            style={{ color: '#1a1206', background: 'var(--db-vc)' }}
            title={`Venture-backed: ${backer}`}
        >
            ★ {backer === 'VC' ? 'VC-backed' : backer}
        </span>
    );
}
