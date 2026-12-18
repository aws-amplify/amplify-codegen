const fs = require('fs');
const path = require('path');
const { parse } = require('@yarnpkg/lockfile');

// Minimum stable releases for GHSA-v56q-mh7h-f735 and GHSA-wf6x-7x77-mvgw.
// Check all consumers, including future paths outside the scoped Relay 12 resolutions.
const minimum = { 3: '3.8.4', 4: '4.3.9', 5: '5.1.8' };
const lock = parse(fs.readFileSync(path.join(__dirname, '../yarn.lock'), 'utf8'));
if (lock.type !== 'success') {
  throw new Error('Cannot verify Immutable in a conflicted yarn.lock');
}

Object.entries(lock.object).forEach(([selector, { version }]) => {
  if (selector.startsWith('immutable@') || selector.includes('@npm:immutable@')) {
    const floor = minimum[version.split('.')[0]];
    if (!floor || !/^\d+\.\d+\.\d+$/.test(version) || version.localeCompare(floor, 'en', { numeric: true }) < 0) {
      throw new Error(`${selector} resolves to Immutable ${version}. Review the supported versions and update yarn.lock.`);
    }
  }
});
