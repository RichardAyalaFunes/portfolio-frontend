import { useParams, useSearchParams } from 'react-router-dom';
import '../../../styles/knowledge.css';
import { KnowledgeHome } from './KnowledgeHome';
import { KnowledgePageView } from './KnowledgePageView';
import { NOTES_SLUG, slugFromPath } from './knowledgeModel.ts';
import { VisualKnowledge } from './visual/VisualKnowledge';
import { visualIdFromSlug } from './visual/visualLinks.ts';

/**
 * /dashboard/knowledge opens the visual lessons, /visual/<id> one of them, /notes the list and search
 * of every full note, and any other path is the slug of one note (it contains slashes). The note view
 * is keyed by its slug so moving between notes starts from a clean state.
 */
export function Knowledge() {
    const params = useParams();
    const [search] = useSearchParams();
    const slug = slugFromPath(params['*']);
    // Links saved before the visual lessons existed look like /dashboard/knowledge?space=practice.
    const isNotes = slug === NOTES_SLUG || (slug === '' && search.has('space'));
    const visualId = isNotes ? null : visualIdFromSlug(slug);

    return (
        <div className="knowledge-scope">
            {isNotes ? (
                <KnowledgeHome />
            ) : visualId !== null ? (
                <VisualKnowledge id={visualId} />
            ) : (
                <KnowledgePageView key={slug} slug={slug} />
            )}
        </div>
    );
}
