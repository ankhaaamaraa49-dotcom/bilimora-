import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { HYPOTHESIS_MISSIONS } from '../src/math/hypothesisLab.ts';
import { computeLiveFormulaFit } from '../src/math/liveDiscoveryFit.ts';

function getMission(id: string) {
  const m = HYPOTHESIS_MISSIONS.find((x) => x.id === id);
  assert.ok(m, `Missing mission ${id}`);
  return m;
}

describe('Live Discovery Fit Diagnostics', () => {
  it('returns null for empty input and parseOk=false for malformed syntax', () => {
    const mission = getMission('disc_freefall');
    assert.equal(computeLiveFormulaFit(mission, '   '), null);
    const bad = computeLiveFormulaFit(mission, 'v = sqrt((2*g*h');
    assert.ok(bad);
    assert.equal(bad.parseOk, false);
    assert.ok(Boolean(bad.parseError));
  });

  it('computes exact R2=1 and SI compatibility using visible rows ONLY (never leaks holdouts)', () => {
    const mission = getMission('disc_freefall');
    const fit = computeLiveFormulaFit(mission, 'v = sqrt(2*g*h)');
    assert.ok(fit);
    assert.equal(fit.parseOk, true);
    assert.equal(fit.totalCount, mission.visibleData?.length);
    assert.equal(fit.points.length, mission.visibleData?.length);
    assert.equal(fit.matchedCount, fit.totalCount);
    assert.ok((fit.r2 ?? 0) > 0.999);
    assert.ok((fit.maxRelError ?? 1) < 0.01);
    assert.equal(fit.siCertificate?.status, 'si_verified');
  });

  it('flags wrong scaling formula with low match count and SI mismatch', () => {
    const mission = getMission('disc_freefall');
    const fit = computeLiveFormulaFit(mission, 'v = g*h');
    assert.ok(fit);
    assert.equal(fit.parseOk, true);
    assert.equal(fit.matchedCount, 0);
    assert.ok((fit.maxRelError ?? 0) > 0.5);
    assert.equal(fit.siCertificate?.status, 'mismatch');
  });

  it('supports math induction missions and free custom mode', () => {
    const gauss = computeLiveFormulaFit(getMission('disc_gauss_sum'), 'S = n*(n+1)/2');
    assert.ok(gauss);
    assert.equal(gauss.parseOk, true);
    assert.equal(gauss.matchedCount, gauss.totalCount);
    assert.ok((gauss.r2 ?? 0) > 0.999999);

    const free = computeLiveFormulaFit(getMission('free_custom'), 'E = m*v^2/2');
    assert.ok(free);
    assert.equal(free.parseOk, true);
    assert.equal(free.points.length, 0);
    assert.equal(free.siCertificate?.status, 'si_verified');
  });
});
