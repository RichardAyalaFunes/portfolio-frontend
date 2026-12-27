import assert from 'node:assert/strict';
import { it } from 'node:test';
import { scoreColorVar } from '../../src/components/dashboard/dashboardTokens.ts';

it('colors by score: gray under 76, yellow 76-81, green 82-89, red 90+', () => {
    assert.equal(scoreColorVar(75), 'var(--db-score-low)');
    assert.equal(scoreColorVar(76), 'var(--db-score-mid)');
    assert.equal(scoreColorVar(81), 'var(--db-score-mid)');
    assert.equal(scoreColorVar(82), 'var(--db-score-high)');
    assert.equal(scoreColorVar(89), 'var(--db-score-high)');
    assert.equal(scoreColorVar(90), 'var(--db-score-top)');
    assert.equal(scoreColorVar(null), 'var(--db-muted)');
});
