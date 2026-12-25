import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkAstEquivalence,
  differentiateAst,
  evaluateAst,
  formatAst,
  parseMathAst,
  simplifyAst,
} from '../src/math/safeAst.ts';
import {
  checkEquationDimensions,
  formatSiVector,
  parseUnitString,
  siEqual,
} from '../src/math/dimensionalCheck.ts';
import {
  extractAndVerifyEquationsFromText,
  verifyFormulaOrEquation,
} from '../src/math/casVerifier.ts';
import {
  stepLorentzRK4,
  solveTitrationPh,
  getTitrationEquivalenceVolume,
} from '../src/utils/scienceLabsMath.ts';
import { computeSpringEquilibrium } from '../src/utils/lab3dPhysicsChem.ts';
import { computeSixDofKinematics } from '../src/utils/amarLabMath.ts';

test('safeAst: parses precedence, implicit multiplication, and unicode symbols', () => {
  const res = parseMathAst('2(x + 3)^2 - √(x) + π');
  assert.equal(res.ok, true);
  if (!res.ok) return;
  const val = evaluateAst(res.ast, { x: 4 });
  assert.ok(val !== null);
  assert.ok(Math.abs(val - (2 * 49 - 2 + Math.PI)) < 1e-10);
});

test('safeAst: blocks code injection and disallowed characters', () => {
  const badInputs = [
    'process.exit(1)',
    'globalThis["eval"]("1+1")',
    '1; alert(1)',
    'function(){return 1}()',
    'x'.repeat(600),
  ];
  for (const input of badInputs) {
    const res = parseMathAst(input);
    assert.equal(res.ok, false, `Expected parser to reject: ${input.slice(0, 32)}`);
  }
});

test('safeAst: symbolic differentiation matches expected derivative', () => {
  const f = parseMathAst('sin(x^2) + 3*x');
  const expected = parseMathAst('2*x*cos(x^2) + 3');
  assert.equal(f.ok && expected.ok, true);
  if (!f.ok || !expected.ok) return;

  const df = simplifyAst(differentiateAst(f.ast, 'x'));
  const eq = checkAstEquivalence(df, expected.ast);
  assert.equal(eq.equivalent, true, `Got derivative: ${formatAst(df)}`);
});

test('safeAst: detects false algebraic equivalence with counterexample', () => {
  const lhs = parseMathAst('(x + 1)^2');
  const rhs = parseMathAst('x^2 + 1');
  assert.equal(lhs.ok && rhs.ok, true);
  if (!lhs.ok || !rhs.ok) return;

  const eq = checkAstEquivalence(lhs.ast, rhs.ast);
  assert.equal(eq.equivalent, false);
  assert.ok(eq.counterexample !== null);
});

test('dimensionalCheck: parses RU and EN SI unit strings identically', () => {
  const en = parseUnitString('kg*m/s^2');
  const ru = parseUnitString('Н');
  const ruBase = parseUnitString('кг*м/с^2');
  assert.equal(en.ok && ru.ok && ruBase.ok, true);
  if (!en.ok || !ru.ok || !ruBase.ok) return;

  assert.equal(siEqual(en.dim, ru.dim), true);
  assert.equal(siEqual(en.dim, ruBase.dim), true);
  assert.equal(formatSiVector(ru.dim), 'kg·m / s^2');
});

test('dimensionalCheck: validates correct physics laws and catches mismatches', () => {
  const validLaws = ['F = m*a', 'E = m*v^2/2', 'P = F*v', 'T = 2*pi*sqrt(L/g)'];
  for (const law of validLaws) {
    const [l, r] = law.split('=');
    const pl = parseMathAst(l);
    const pr = parseMathAst(r);
    assert.equal(pl.ok && pr.ok, true);
    if (!pl.ok || !pr.ok) continue;
    const report = checkEquationDimensions(pl.ast, pr.ast);
    assert.equal(report.status, 'compatible', `Expected SI compatible for ${law}, got ${report.summary}`);
  }

  const badL = parseMathAst('F');
  const badR = parseMathAst('m*v');
  assert.equal(badL.ok && badR.ok, true);
  if (!badL.ok || !badR.ok) return;
  const badReport = checkEquationDimensions(badL.ast, badR.ast);
  assert.equal(badReport.status, 'mismatch');
});

test('casVerifier: produces reproducible checksums and extracts equations from text', () => {
  const cert1 = verifyFormulaOrEquation('d/dx(sin(x^2)) = 2*x*cos(x^2)');
  const cert2 = verifyFormulaOrEquation('d/dx(sin(x^2)) = 2*x*cos(x^2)');
  assert.equal(cert1.status, 'verified');
  assert.equal(cert1.reproChecksum, cert2.reproChecksum);
  assert.match(cert1.reproChecksum, /^CAS-[0-9A-F]{8}$/);

  const badLaw = verifyFormulaOrEquation('F = m*v');
  assert.equal(badLaw.status, 'mismatch');

  const extracted = extractAndVerifyEquationsFromText('Check F = m*a and (x+1)^2 = x^2 + 2*x + 1 please');
  assert.ok(extracted.length >= 2);
});

test('physics regression: Lorentz RK4 conserves kinetic energy in pure B field', () => {
  let state = { x: 0, y: 0, vx: 3.0, vy: 4.0, trail: [] as Array<[number, number]> };
  const initialSpeed = Math.hypot(state.vx, state.vy);

  for (let i = 0; i < 400; i++) {
    const next = stepLorentzRK4(state, { chargeToMassRatio: 1.0, bTesla: 1.5, eScaled: 0 }, 0.01);
    state = { ...next, trail: [] };
  }

  const finalSpeed = Math.hypot(state.vx, state.vy);
  assert.ok(
    Math.abs(finalSpeed - initialSpeed) / initialSpeed < 1e-5,
    `Speed drift too high: ${initialSpeed} -> ${finalSpeed}`
  );
});

test('chemistry regression: strong acid titration is monotonic and pH=7 at equivalence', () => {
  const eqVol = getTitrationEquivalenceVolume(25, 0.1, 0.1);
  assert.ok(Math.abs(eqVol - 25) < 1e-9);

  let prevPh = -1;
  for (const added of [0, 10, 20, 25, 30, 40]) {
    const ph = solveTitrationPh({
      acidType: 'hcl',
      acidVolMl: 25,
      acidConcM: 0.1,
      baseConcM: 0.1,
      addedBaseMl: added,
    });
    assert.ok(ph > prevPh, `pH should increase monotonically at ${added} mL`);
    prevPh = ph;
    if (added === 25) {
      assert.ok(Math.abs(ph - 7.0) < 0.02, `Expected pH ≈ 7.0 at equivalence, got ${ph}`);
    }
  }
});

test('mechanics & robotics regression: spring coupling and 6-DoF singularity detection', () => {
  const single = computeSpringEquilibrium({
    stiffness1NPerM: 60,
    stiffness2NPerM: 60,
    couplingMode: 'single',
    massKg: 0.3,
    gravityMs2: 9.81,
  });
  const series = computeSpringEquilibrium({
    stiffness1NPerM: 60,
    stiffness2NPerM: 60,
    couplingMode: 'series',
    massKg: 0.3,
    gravityMs2: 9.81,
  });
  const parallel = computeSpringEquilibrium({
    stiffness1NPerM: 60,
    stiffness2NPerM: 60,
    couplingMode: 'parallel',
    massKg: 0.3,
    gravityMs2: 9.81,
  });

  assert.equal(series.effectiveK, 30);
  assert.equal(parallel.effectiveK, 120);
  assert.ok(Math.abs(series.extensionMeters - 2 * single.extensionMeters) < 1e-9);
  assert.ok(Math.abs(parallel.extensionMeters - 0.5 * single.extensionMeters) < 1e-9);

  const wristLock = computeSixDofKinematics([0, 20, -30, 0, 0, 0]);
  assert.equal(wristLock.isSingularity, true);
  assert.equal(wristLock.jacobianCondition, 'wrist_singularity');
});
