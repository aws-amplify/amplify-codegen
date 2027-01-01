import { buildSchema } from 'graphql';
import { pluginSync } from '../plugin';

const schema = buildSchema(/* GraphQL */ `
  directive @model on OBJECT
  scalar AWSDate
  scalar AWSTimestamp
  enum Color { RED BLUE }
  type Tile { name: String! }
  type Game @model {
    id: ID!
    names: [String]
    requiredNames: [String]!
    denseNames: [String!]
    strictNames: [String!]!
    scores: [Int]
    weights: [Float]
    dates: [AWSDate]
    times: [AWSTimestamp]
    colors: [Color]
    strictColors: [Color!]
    tiles: [Tile]
    strictTiles: [Tile!]!
  }
`);

describe('Dart list nullability', () => {
  const options = { target: 'dart', preserveDartListNullability: true };
  const output = pluginSync(schema, [], options);

  it.each([
    ['names', 'List<String?>?'],
    ['requiredNames', 'List<String?>'],
    ['denseNames', 'List<String>?'],
    ['strictNames', 'List<String>'],
  ])('uses the outer nullability for the %s getter and explicit clearing', (name, type) => {
    expect(output).toContain(`${type} get ${name}`);
    expect(output).toContain(`ModelFieldValue<${type}>? ${name}`);
  });

  it('uses the same element types when constructing, copying and decoding', () => {
    expect(output).toContain('required List<String?> requiredNames');
    expect(output).toContain('List<String?>.unmodifiable(requiredNames)');
    expect(output).toContain('List<String?>? requiredNames');
    expect(output).toContain("json['names']?.cast<String?>()");
    expect(output).toContain("json['denseNames']?.cast<String>()");
    expect(output).toContain('e == null ? null : (e as num).toInt()');
    expect(output).toContain('e == null ? null : (e as num).toDouble()');
  });

  it('guards both directions of temporal conversions, including shared scalar mappings', () => {
    const custom = pluginSync(schema, [], { ...options, scalars: { AWSDate: 'Moment', AWSTimestamp: 'Moment' } });
    expect(custom).toContain('e == null ? null : Moment.fromString(e)');
    expect(custom).toContain('e == null ? null : Moment.fromSeconds(e)');
    expect(custom).toContain('e?.format()');
    expect(custom).toContain('e?.toSeconds()');
    expect(custom).toContain("id = json['id']");
  });

  it('uses schema nullability even with dynamic or already nullable output types', () => {
    const custom = pluginSync(schema, [], { ...options, scalars: { String: 'dynamic', AWSDate: 'String?', AWSTimestamp: 'Moment?' } });
    expect(custom).toContain("json['names']?.cast<dynamic>()");
    expect(custom).toContain('List<Object>? get denseNames');
    expect(custom).toContain("json['denseNames']?.cast<Object>()");
    expect(custom).toContain("json['dates']?.cast<String?>()");
    expect(custom).toContain('List<Moment?>? get times');
    expect(custom).toContain('e == null ? null : Moment.fromSeconds(e)');
  });

  it('distinguishes a null item from an unknown enum name', () => {
    expect(output).toContain('List<Color?>? get colors');
    expect(output).toContain('e == null ? null : amplify_core.enumFromString<Color>(e, Color.values)!');
    expect(output).toContain('List<Color>? get strictColors');
    expect(output).toContain('.map((e) => amplify_core.enumFromString<Color>(e, Color.values)!)');
  });

  it('keeps embedded positions, accepts wrapped values and rejects invalid nulls', () => {
    expect(output).toContain('List<Tile?>? get tiles');
    expect(output).toContain("e == null ? null : Tile.fromJson(new Map<String, dynamic>.from(e['serializedData'] ?? e))");
    expect(output).not.toContain('.where((e) => e != null)');
    expect(output).toContain("throw amplify_core.AmplifyCodeGenModelException('Null item in strictTiles')");
  });
});
