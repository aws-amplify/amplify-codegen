import * as fs from 'fs-extra';
import { parse, Source } from 'graphql';
import { tmpdir } from 'os';
import { join } from 'path';
import generate, { generateFromString } from '../src/generate';
import * as loading from '../src/loading';
import type { Target } from '../src/types';

const fixtures = join(__dirname, 'fixtures', 'starwars');
const schema = join(fixtures, 'schema.json');
const hero = join(fixtures, 'HeroName.graphql');

describe('generated files', () => {
  let root: string;

  beforeEach(() => {
    root = fs.mkdtempSync(join(tmpdir(), 'generated files-'));
  });

  afterEach(() => {
    jest.restoreAllMocks();
    fs.removeSync(root);
  });

  test('Flow Modern creates missing parents and clears only the generated directory on rerun', () => {
    const source = join(root, 'nested', 'queries', 'hero.graphql');
    const output = join(root, 'nested', 'queries', '__generated__');
    const query = 'query HeroName { hero { name } }';
    const run = () => generate([source], schema, output, '', 'flow-modern', 'gql', {});

    // Flow writes beside the source. A virtual document lets us exercise a missing parent on the first run.
    const initial = new Source(`${query} query HeroId { hero { id } }`, source);
    jest.spyOn(loading, 'loadAndMergeQueryDocuments').mockReturnValueOnce(parse(initial));
    run();
    expect(fs.readdirSync(output).sort()).toEqual(['HeroId.js', 'HeroName.js']);
    const generated = fs.readFileSync(join(output, 'HeroName.js'), 'utf8');
    expect(generated).toContain('export type HeroName =');

    fs.writeFileSync(source, query);
    fs.outputFileSync(join(output, 'stale', 'old.js'), 'stale');
    run();
    expect(fs.readdirSync(output)).toEqual(['HeroName.js']);
    expect(fs.readFileSync(join(output, 'HeroName.js'), 'utf8')).toBe(generated);
    expect(fs.readFileSync(source, 'utf8')).toBe(query);
  });

  test('a parse failure leaves the last successful output intact', () => {
    const source = join(root, 'hero.graphql');
    const output = join(root, '__generated__');
    const run = () => generate([source], schema, output, '', 'flow-modern', 'gql', {});
    fs.copyFileSync(hero, source);
    run();
    const generated = fs.readFileSync(join(output, 'HeroName.js'), 'utf8');

    fs.writeFileSync(source, 'query HeroName {');
    expect(run).toThrow('Could not parse graphql operations');
    expect(fs.readFileSync(join(output, 'HeroName.js'), 'utf8')).toBe(generated);
  });

  test('Swift replaces a stale directory with the shared types and the selected operation', () => {
    const output = join(root, 'swift');
    fs.outputFileSync(join(output, 'stale.swift'), 'old');

    generate([hero, join(fixtures, 'TwoHeroes.graphql')], schema, output, hero, 'swift', 'gql', { complexObjectSupport: 'auto' });

    expect(fs.readdirSync(output).sort()).toEqual(['HeroName.graphql.swift', 'Types.graphql.swift']);
    expect(fs.readFileSync(join(output, 'HeroName.graphql.swift'), 'utf8')).toContain('HeroNameQuery');
  });

  const singleFileTargets: Target[] = ['json', 'ts', 'typescript', 'flow', 'scala', 'angular', 'swift'];
  test.each(singleFileTargets)('%s writes the same single file as in-memory generation without clearing siblings', target => {
    const output = join(root, 'nested', 'API');
    const sibling = join(root, 'nested', 'keep.txt');
    fs.outputFileSync(sibling, 'keep');
    const source = new Source(fs.readFileSync(hero, 'utf8'), hero);
    const expected = generateFromString(fs.readFileSync(schema, 'utf8'), true, [source], target, false, {});

    generate([hero], schema, output, '', target, 'gql', {});

    expect(Object.values(expected)).toEqual([fs.readFileSync(output, 'utf8')]);
    expect(fs.readFileSync(sibling, 'utf8')).toBe('keep');
  });
});

test('references each concrete fragment type by its scoped name in the Flow union', () => {
  const sdl = fs.readFileSync(join(fixtures, 'schema.graphql'), 'utf8');
  const fragment = new Source(
    'fragment Detail on Character { __typename ... on Droid { primaryFunction } ... on Human { height } }',
    'hero.graphql',
  );
  const files = generateFromString(sdl, false, [fragment], 'flow-modern', false, {});
  const output = files[join('__generated__', 'Detail.js')];

  expect(output).toContain('export type Detail_Droid =');
  expect(output).toContain('export type Detail_Human =');
  expect(output).toContain('export type Detail = Detail_Droid | Detail_Human;');
});

test('Flow marks a nullable union on the field reference and keeps both declaration names valid', () => {
  const sdl = `
    type Query { optional: Result required: Result! }
    union Result = User | Team
    type User { name: String! }
    type Team { members: Int! }
  `;
  const query = new Source(
    `query Search {
      match: optional { ... on User { name } ... on Team { members } }
      required { ... on User { name } ... on Team { members } }
    }`,
    'search.graphql',
  );
  const files = generateFromString(sdl, false, [query], 'flow-modern', false, {});
  const output = files[join('__generated__', 'Search.js')];

  expect(output).toContain('export type Search_match =');
  expect(output).toContain('export type Search_required =');
  expect(output).toContain('match: ?Search_match');
  expect(output).toContain('required: Search_required');
});
