import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { AdaptiveQualityGovernor } from '../src/three/qualityGovernor.ts';

test('AdaptiveQualityGovernor: downgrades smoothly under sustained slow frames with cooldown', () => {
  const gov = new AdaptiveQualityGovernor({
    windowSize: 30,
    cooldownFrames: 25,
    downgradeFrameMs: 28,
    upgradeFrameMs: 14,
  });
  assert.equal(gov.getProfile().tier, 'high');

  // Feed 30 slow frames (~42ms / 24fps) -> should step down once to medium
  let lastChanged = false;
  for (let i = 0; i < 30; i++) {
    const res = gov.recordFrame(42);
    if (res.changed) lastChanged = true;
  }
  assert.equal(lastChanged, true);
  assert.equal(gov.getProfile().tier, 'medium');

  // Feed another 30 slow frames -> should step down to low and disable shadows
  for (let i = 0; i < 30; i++) {
    gov.recordFrame(45);
  }
  assert.equal(gov.getProfile().tier, 'low');
  assert.equal(gov.getProfile().shadowsEnabled, false);
});

test('AdaptiveQualityGovernor: upgrades back up when frame times stay fast', () => {
  const gov = new AdaptiveQualityGovernor({
    initialTier: 'low',
    windowSize: 30,
    cooldownFrames: 20,
    downgradeFrameMs: 28,
    upgradeFrameMs: 14.5,
  });
  assert.equal(gov.getProfile().tier, 'low');

  for (let i = 0; i < 40; i++) {
    gov.recordFrame(10);
  }
  assert.equal(gov.getProfile().tier, 'medium');

  for (let i = 0; i < 40; i++) {
    gov.recordFrame(9);
  }
  assert.equal(gov.getProfile().tier, 'high');
  assert.equal(gov.getProfile().shadowsEnabled, true);
});

test('AdaptiveQualityGovernor: respects manual override and software WebGL guard', () => {
  const soft = new AdaptiveQualityGovernor({ isSoftwareGl: true });
  assert.equal(soft.getProfile().tier, 'low');
  for (let i = 0; i < 60; i++) soft.recordFrame(8);
  assert.equal(soft.getProfile().tier, 'low');

  const manual = new AdaptiveQualityGovernor({ initialTier: 'high' });
  manual.setOverride('medium');
  for (let i = 0; i < 60; i++) manual.recordFrame(55);
  assert.equal(manual.getProfile().tier, 'medium');
  assert.equal(manual.getStats().override, 'medium');
});

test('AdaptiveQualityGovernor: clamps tab-background spikes and ignores invalid values', () => {
  const gov = new AdaptiveQualityGovernor({ windowSize: 30, cooldownFrames: 20 });
  for (let i = 0; i < 20; i++) gov.recordFrame(12);
  gov.recordFrame(Number.NaN);
  gov.recordFrame(-5);
  gov.recordFrame(99999); // clamped to 250ms, one spike shouldn't crash fps to 0
  const stats = gov.getStats();
  assert.ok(stats.fps > 10 && Number.isFinite(stats.p95FrameMs));
});

test('Offline PWA artifacts exist, parse cleanly, and sw.js bypasses API routes', () => {
  const manifestPath = path.resolve(process.cwd(), 'public/manifest.webmanifest');
  const swPath = path.resolve(process.cwd(), 'public/sw.js');
  const iconPath = path.resolve(process.cwd(), 'public/icon.svg');

  assert.equal(fs.existsSync(manifestPath), true);
  assert.equal(fs.existsSync(swPath), true);
  assert.equal(fs.existsSync(iconPath), true);

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.short_name.length <= 12, true);
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.start_url, '/');

  const swText = fs.readFileSync(swPath, 'utf8');
  assert.match(swText, /startsWith\('\/api\/'\)/);
  assert.match(swText, /startsWith\('\/auth\/'\)/);
});
