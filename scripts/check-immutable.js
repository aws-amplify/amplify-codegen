const fs = require('fs');
const path = require('path');
const { parse } = require('@yarnpkg/lockfile');

// GHSA-v56q-mh7h-f735 raises the minimum for all three majors beyond GHSA-wf6x-7x77-mvgw.
// This check covers this workspace's yarn.lock. New majors require review.
// When the supported majors or advisory floors change, update IMMUTABLE_MINIMUMS
// and the boundary cases in check-immutable.test.js, then run yarn check-immutable.
const IMMUTABLE_MINIMUMS = { 3: '3.8.4', 4: '4.3.9', 5: '5.1.8' };

function checkImmutable(source) {
  const lock = parse(source);
  if (lock.type !== 'success') {
    throw new Error('Cannot verify Immutable in a conflicted yarn.lock');
  }

  Object.entries(lock.object).forEach(([selector, { version }]) => {
    // For npm aliases, check the target package, with or without a requested range.
    const target = selector.includes('@npm:') ? selector.split('@npm:')[1] : selector;
    if (target !== 'immutable' && !target.startsWith('immutable@')) return;

    if (typeof version !== 'string' || !/^(0|[1-9]\d*)(\.(0|[1-9]\d*)){2}$/.test(version)) {
      throw new Error(`${selector} must resolve to a stable Immutable version in yarn.lock. Found ${version}.`);
    }
    const minimum = IMMUTABLE_MINIMUMS[version.split('.')[0]];
    if (!minimum) {
      throw new Error(`${selector} resolves to unsupported Immutable ${version}. Review IMMUTABLE_MINIMUMS in scripts/check-immutable.js.`);
    }
    if (version.localeCompare(minimum, 'en', { numeric: true }) < 0) {
      throw new Error(`${selector} resolves to Immutable ${version}. Update yarn.lock to at least ${minimum} for this major.`);
    }
  });
}

if (require.main === module) {
  checkImmutable(fs.readFileSync(path.join(__dirname, '../yarn.lock'), 'utf8'));
}

module.exports = { checkImmutable };
