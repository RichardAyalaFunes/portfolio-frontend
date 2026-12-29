import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
    undoTracking,
    withActivity,
    docOf,
    formatHeading,
    hasLink,
    parseHeading, actionsFor, runAction, sectionOf, stageReached, statusOf, withStage } from '../../src/components/dashboard/workspaceModel.ts';

const role = (over: Record<string, unknown> = {}) => ({
    status: 'To validate',
    application_stage: 'Not applied',
    live_state: null,
    drop_stage: null,
    drop_reason: null,
    score: 80,
    workspace: {},
    ...over,
});

describe('workspace model', () => {
    it('puts roles in Notion-style sections', () => {
        assert.equal(sectionOf(role()), 'review');
        assert.equal(sectionOf(role({ status: 'Approved' })), 'apply');
        assert.equal(sectionOf(role({ status: 'Approved', application_stage: 'Applied' })), 'active');
        assert.equal(sectionOf(role({ application_stage: 'Closed' })), 'closed');
    });

    it('keeps status and the furthest stage apart', () => {
        const r = role({ application_stage: 'Closed', workspace: { outcome: 'Missed', stage_dates: withStage({}, 'Technical', '2026-12-02').stage_dates } });
        assert.equal(statusOf(r).label, 'Missed');
        assert.deepEqual(stageReached(r), { stage: 'Technical', date: '2026-12-02', index: 2 });
    });

    it('Applied with a CV dates the stage, stores the CV and logs it', () => {
        const res = runAction(role({ status: 'Approved' }), 'applied', 'Founding');
        assert.deepEqual(res.patch, { status: 'Approved', stage: 'Applied' });
        assert.ok(res.workspace.stage_dates?.Applied);
        assert.equal(res.workspace.artifacts?.[0].title, 'Founding CV');
        assert.match(res.workspace.activity?.at(-1)?.text ?? '', /Founding CV/);
    });

    it('offers the next stage, and closing records how it ended', () => {
        const active = role({ status: 'Approved', application_stage: 'Applied', workspace: { stage_dates: { Applied: '2026-12-01' } } });
        assert.equal(actionsFor(active)[0].id, 'reach:Screening');
        const closed = runAction(active, 'close', 'Not even close');
        assert.deepEqual(closed.patch, { stage: 'Closed' });
        assert.equal(closed.workspace.outcome, 'Not even close');
        assert.match(closed.workspace.activity?.at(-1)?.text ?? '', /after Applied/);
    });
});

describe('notes doc', () => {
    it('starts empty instead of copying the AI notes in', () => {
        assert.deepEqual(docOf({}), { blocks: [{ t: 'p', x: '' }], pages: [] });
    });

    it('keeps heading levels through the one heading type the backend stores', () => {
        for (const level of [1, 2, 3] as const) assert.deepEqual(parseHeading(formatHeading(level, 'Prep')), { level, text: 'Prep' });
        assert.deepEqual(parseHeading('Saved before levels existed'), { level: 1, text: 'Saved before levels existed' });
        assert.deepEqual(parseHeading('#hashtag'), { level: 1, text: '#hashtag' });
    });
});

describe('hasLink', () => {
    it('sees the same posting through protocol, www and trailing slash', () => {
        assert.equal(hasLink([{ url: 'http://www.jobs.dev/1/' }], 'https://jobs.dev/1'), true);
        assert.equal(hasLink([{ url: 'https://jobs.dev/2' }], 'https://jobs.dev/1'), false);
    });
});

describe('undoTracking', () => {
    it('takes back one step and keeps what he typed after it', () => {
        const role = { status: 'Approved', application_stage: 'Not applied', live_state: null, drop_stage: null, drop_reason: null, score: 90 };
        const before = withActivity({}, 'Found', 'found', 'Search');
        const { workspace: after } = runAction({ ...role, workspace: before }, 'applied', 'Founding');
        const later = withActivity({ ...after, money: { want: 'USD 6k' } }, 'Emailed the CTO');
        const undone = undoTracking(later, before, after);
        assert.deepEqual(undone.activity?.map((e) => e.text), ['Found', 'Emailed the CTO']);
        assert.deepEqual(undone.artifacts, []);
        assert.deepEqual(undone.stage_dates, {});
        assert.equal(undone.money?.want, 'USD 6k');
    });

    it('puts back stand-by and the outcome', () => {
        assert.equal(undoTracking({}, { standby: true }, {}).standby, true);
        assert.equal('outcome' in undoTracking({ outcome: 'Missed' }, {}, { outcome: 'Missed' }), false);
    });
});
