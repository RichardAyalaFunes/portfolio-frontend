import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { matchesSearch, roleKinds, scoreTier, vcBacker } from '../../src/components/dashboard/roleSignals.ts';

describe('roleKinds', () => {
    it('reads kinds from the title and the lanes', () => {
        assert.deepEqual(roleKinds({ title: 'Senior AI Full-Stack Engineer', group: null }), ['ai', 'fullstack']);
        assert.deepEqual(roleKinds({ title: 'Backend Engineer', group: null }), ['backend']);
        assert.deepEqual(roleKinds({ title: 'Engineer', group: 'forward_deployed_engineer' }), ['fde']);
        // 'backend' and 'fde' are the lane names the agents really store.
        assert.deepEqual(roleKinds({ title: 'Software Engineer', group: 'backend' }), ['backend']);
        assert.deepEqual(roleKinds({ title: 'Engineer', group: 'fde' }), ['fde']);
        assert.deepEqual(roleKinds({ title: 'Founding Engineer', group: null }), ['founding']);
        assert.deepEqual(roleKinds({ title: 'Designer', group: null }), []);
    });
});

describe('vcBacker', () => {
    it('YC from the source or a tag, a named fund from the text, else null', () => {
        assert.equal(vcBacker({ source: 'ycombinator' }), 'YC');
        assert.equal(vcBacker({ source: 'linkedin', tags: ['vc:Sequoia'] }), 'Sequoia');
        assert.equal(vcBacker({ source: 'linkedin', tags: ['vc_backed'] }), 'VC');
        assert.equal(vcBacker({ source: 'linkedin', why_apply: 'Series A led by Andreessen Horowitz' }), 'a16z');
        assert.equal(vcBacker({ source: 'linkedin', notes: 'They are YC W24' }), 'YC');
        assert.equal(vcBacker({ source: 'linkedin', why_apply: 'Python and React' }), null);
    });
});

describe('scoreTier', () => {
    it('gray under 76, yellow 76-81, green 82-89, red 90+', () => {
        assert.deepEqual([null, 75, 76, 81, 82, 89, 90].map(scoreTier), [0, 1, 2, 2, 3, 3, 4]);
    });
});

describe('matchesSearch', () => {
    const app = {
        title: 'AI Engineer',
        company: 'Acme Labs',
        jd_url: 'https://www.linkedin.com/jobs/view/7000000001/?trk=x',
        postings: [{ id: 'p', url: 'https://jobs.ashbyhq.com/acme-labs/1', source: 'ashby' }],
        tags: ['location_unsure'],
        notes: 'Talked to Sam',
    };
    it('matches title, company, notes and tags', () => {
        assert.ok(matchesSearch(app, 'acme'));
        assert.ok(matchesSearch(app, 'sam'));
        assert.ok(matchesSearch(app, 'location'));
        assert.ok(!matchesSearch(app, 'stripe'));
    });
    it('matches a pasted link against any posting link, ignoring protocol, www and query', () => {
        assert.ok(matchesSearch(app, 'https://linkedin.com/jobs/view/7000000001'));
        assert.ok(matchesSearch(app, 'https://jobs.ashbyhq.com/acme-labs/1?utm=1'));
        assert.ok(!matchesSearch(app, 'https://linkedin.com/jobs/view/1'));
    });
});
