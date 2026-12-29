import { useState } from 'react';
import { CopyButton } from './CopyButton';
import { ExternalLink } from 'lucide-react';
import { dashboardApi, type RoleContact } from '../../api/dashboardApi';

const STAGES = ['not_contacted', 'sent', 'replied'] as const;

const STAGE_LABEL: Record<string, string> = {
    not_contacted: 'Not contacted',
    sent: 'Sent',
    replied: 'Replied',
};

function ContactRow({
    contact,
    ranked,
    onStageChange,
}: {
    contact: RoleContact;
    ranked: boolean;
    onStageChange: (stage: string) => void;
}) {
    const overLimit = contact.message_draft ? contact.message_draft.length > 200 : false;
    return (
        <div
            className="p-4 rounded-xl"
            style={{ background: 'var(--db-surface)' }}
        >
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                        {ranked && contact.priority_rank && (
                            <span
                                className="inline-flex items-center justify-center w-6 h-6 rounded-full db-meta font-semibold shrink-0"
                                style={{ background: 'var(--db-surface-3)', color: 'var(--db-text)' }}
                            >
                                {contact.priority_rank}
                            </span>
                        )}
                        <p className="db-body font-medium truncate">{contact.name}</p>
                    </div>
                    {contact.title && (
                        <p className="db-meta truncate" style={{ color: 'var(--db-muted)' }}>
                            {contact.title}
                        </p>
                    )}
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                        {contact.category && (
                            <span className="db-meta" style={{ color: 'var(--db-muted)' }}>
                                {contact.category.charAt(0).toUpperCase() + contact.category.slice(1).replace(/_/g, ' ')}
                            </span>
                        )}
                        {contact.connection_degree && (
                            <span className="db-meta" style={{ color: 'var(--db-muted)' }}>
                                {contact.connection_degree}
                                {contact.mutual_connections ? ` · ${contact.mutual_connections} mutual` : ''}
                            </span>
                        )}
                    </div>
                </div>
                {contact.linkedin_url && (
                    <a
                        href={contact.linkedin_url}
                        target="_blank"
                        rel="noreferrer"
                        className="db-btn db-btn--quiet db-btn--icon"
                        aria-label="Open LinkedIn profile"
                    >
                        <ExternalLink size={16} />
                    </a>
                )}
            </div>

            {contact.reason && (
                <p className="db-meta mt-2" style={{ color: 'var(--db-muted)' }}>
                    {contact.reason}
                </p>
            )}

            {contact.message_draft && (
                <div className="mt-2 p-4 rounded-lg db-body" style={{ background: 'var(--db-surface-2)' }}>
                    <p className="whitespace-pre-wrap db-body">{contact.message_draft}</p>
                    <div className="flex items-center justify-between mt-1.5">
                        <span
                            className="db-meta"
                            style={{ color: overLimit ? 'var(--db-band-drop)' : 'var(--db-muted)' }}
                        >
                            {contact.message_draft.length} / 200 chars
                        </span>
                        <CopyButton text={contact.message_draft} />
                    </div>
                </div>
            )}

            <div className="mt-2">
                <select
                    value={contact.outreach_stage ?? 'not_contacted'}
                    onChange={(e) => onStageChange(e.target.value)}
                    className="db-input w-full"
                    aria-label="Outreach stage"
                >
                    {STAGES.map((s) => (
                        <option key={s} value={s}>
                            {STAGE_LABEL[s]}
                        </option>
                    ))}
                </select>
            </div>
        </div>
    );
}

export function ContactList({
    applicationId,
    contacts,
    onUpdated,
}: {
    applicationId: string;
    contacts: RoleContact[];
    onUpdated: (contacts: RoleContact[]) => void;
}) {
    const [showAll, setShowAll] = useState(false);
    if (!contacts.length) return null;

    const sorted = [...contacts].sort((a, b) => (a.priority_rank ?? 99) - (b.priority_rank ?? 99));
    const top = sorted.filter((c) => c.priority_rank !== null && c.priority_rank <= 3);
    const rest = sorted.filter((c) => !top.includes(c));

    async function handleStageChange(contactId: string, stage: string) {
        const updated = await dashboardApi.updateContactStage(applicationId, contactId, stage);
        onUpdated(updated.contacts);
    }

    return (
        <section>
            <h2 className="db-heading mb-2">People to contact</h2>
            <div className="flex flex-col gap-2">
                {top.map((c) => (
                    <ContactRow key={c.id} contact={c} ranked onStageChange={(s) => handleStageChange(c.id, s)} />
                ))}
            </div>
            {rest.length > 0 && (
                <>
                    <button
                        onClick={() => setShowAll((v) => !v)}
                        className="db-meta mt-2"
                        style={{ color: 'var(--db-accent)' }}
                    >
                        {showAll ? 'Hide' : `Show ${rest.length} more contact${rest.length > 1 ? 's' : ''}`}
                    </button>
                    {showAll && (
                        <div className="flex flex-col gap-2 mt-2">
                            {rest.map((c) => (
                                <ContactRow
                                    key={c.id}
                                    contact={c}
                                    ranked={false}
                                    onStageChange={(s) => handleStageChange(c.id, s)}
                                />
                            ))}
                        </div>
                    )}
                </>
            )}
        </section>
    );
}
