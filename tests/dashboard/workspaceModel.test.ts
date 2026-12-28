import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { actionsFor, runAction, sectionOf, stageReached, statusOf, withStage } from '../../src/components/dashboard/workspaceModel.ts';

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
