import { before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { visualHrefForNote, visualIdFromSlug } from '../../src/components/dashboard/knowledge/visual/visualLinks.ts';

interface Flow {
    t: string;
    nodes: Record<string, unknown>;
    b: Array<[string, string]>;
}
interface Lesson {
    q: string;
    l: string[];
    f?: Flow[];
}
interface Library {
    ORDER: string[];
    PAGE: (id: string) => Lesson;
    LESSON: Record<string, string>;
    FOLDER: Record<string, string>;
}

const ENGINE = '../../src/components/dashboard/knowledge/visual/engine/';
let library: Library;
let words: Record<string, Array<[string, string]>>;

before(async () => {
    // The engine reads these once while loading; node has neither.
    Object.assign(globalThis, { document: {}, window: {}, matchMedia: () => ({ matches: false }) });
    library = (await import(`${ENGINE}library.js`)) as Library;
    words = ((await import(`${ENGINE}words.js`)) as { WORDS: typeof words }).WORDS;
});

describe('visual lessons', () => {
    it('gives every lesson a question and explained keywords', () => {
        for (const id of library.ORDER) {
            assert.ok(library.PAGE(id).q, id);
            assert.ok(words[id]?.length > 0 && words[id].every(([term, meaning]) => term && meaning), id);
        }
    });

    it('moves every animation step between shapes that exist', () => {
        for (const id of library.ORDER) {
            for (const flow of library.PAGE(id).f ?? []) {
                for (const [moves] of flow.b) {
                    for (const move of moves ? moves.split(',') : []) {
                        for (const node of move.split('>')) assert.ok(flow.nodes[node], `${id} / ${flow.t}: ${move}`);
                    }
                }
            }
        }
    });

    it('links every full note to a visual lesson that lists it', () => {
        for (const [number, file] of Object.entries(library.LESSON)) {
            const href = visualHrefForNote(`learn/${library.FOLDER[number.split('.')[0]]}/${file}`);
            assert.ok(href, number);
            assert.ok(library.PAGE(href.split('/').pop() ?? '').l.includes(number), number);
        }
    });
});

describe('visualIdFromSlug', () => {
    it('separates the library, a lesson and a full note', () => {
        assert.equal(visualIdFromSlug(''), 'library');
        assert.equal(visualIdFromSlug('visual/queue'), 'queue');
        assert.equal(visualIdFromSlug('learn/1-backend/1-4-queues'), null);
    });

    it('does not mistake an inherited property for a note', () => {
        assert.equal(visualHrefForNote('toString'), null);
    });
});
