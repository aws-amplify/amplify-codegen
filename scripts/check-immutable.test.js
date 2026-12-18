const { checkImmutable } = require('./check-immutable');

const entry = (selector, version) => `"${selector}":\n  version "${version}"\n`;

describe('checkImmutable', () => {
  test.each([
    ['3.8.3', '3.8.4'],
    ['4.3.8', '4.3.9'],
    ['5.1.7', '5.1.8'],
  ])('rejects %s and accepts the minimum %s', (older, minimum) => {
    expect(() => checkImmutable(entry('immutable@*', older))).toThrow(minimum);
    expect(() => checkImmutable(entry('immutable@*', minimum))).not.toThrow();
  });

  test('compares components numerically and allows the scoped Relay 12 resolution', () => {
    expect(() => checkImmutable('immutable@^4.3.9, immutable@~3.7.6:\n  version "4.3.10"\n')).not.toThrow();
  });

  test.each(['immutable@~3.7.6', 'alias@npm:immutable', '@scope/name@npm:immutable@^3'])('checks an additional selector %s', selector => {
    const current = entry('immutable@^4.3.9', '4.3.9') + entry('immutable@^5.1.5', '5.2.1');
    expect(() => checkImmutable(current + entry(selector, '3.7.6'))).toThrow(selector);
  });

  test.each(['immutable@npm:semver@^7', 'alias@npm:immutable-js@^7', '@scope/immutable@^7'])('ignores unrelated package %s', selector => {
    expect(() => checkImmutable(entry(selector, '7.0.0'))).not.toThrow();
  });

  test('rejects conflict markers even if Yarn can merge both sides', () => {
    const side = entry('immutable@^5', '5.2.1');
    expect(() => checkImmutable(`<<<<<<< HEAD\n${side}=======\n${side}>>>>>>> branch\n`)).toThrow('conflicted yarn.lock');
  });

  test.each(['5.1.8-rc.1', '5.2', '5.02.0'])('rejects an unstable or malformed version %s', version => {
    expect(() => checkImmutable(entry('immutable@*', version))).toThrow('stable Immutable version');
  });

  test('points maintainers to the supported majors for an unknown release', () => {
    expect(() => checkImmutable(entry('immutable@^6', '6.0.0'))).toThrow(/unsupported Immutable 6\.0\.0.*IMMUTABLE_MINIMUMS/);
  });
});
