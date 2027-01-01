import { generateModels, generateModelsSync, GenerateModelsOptions, ModelsTarget } from '..';
import { readSchema } from './utils';

const generators = ['generateModels', 'generateModelsSync'] as const;
const targets: ModelsTarget[] = ['java', 'swift', 'javascript', 'typescript', 'dart', 'introspection'];

async function runGenerator(generator: (typeof generators)[number], options: GenerateModelsOptions) {
  if (generator === 'generateModels') {
    return await generateModels(options);
  } else {
    return generateModelsSync(options);
  }
}

describe.each(generators)('generateModels with', (generator) => {
    describe('targets', () => {
      test.each(targets)(`basic`, async (target) => {
        const options: GenerateModelsOptions = {
          schema: readSchema('blog-model.graphql'),
          target,
        };
        const models = await runGenerator(generator, options);
        expect(models).toMatchSnapshot();
      });
    });

    test(`improve pluralization swift`, async () => {
      const options: GenerateModelsOptions = {
        schema: readSchema('blog-model.graphql'),
        target: 'swift',
        improvePluralization: true,
      };
      const models = await runGenerator(generator, options);
      expect(models).toMatchSnapshot();
    });

    test('does not fail on custom directives', async () => {
      const options: GenerateModelsOptions = {
        schema: `
          type Blog @customModel {
            id: ID!
            name: String! @customField
          }`,
        target: 'introspection',
        directives: `
          directive @customModel on OBJECT
          directive @customField on FIELD_DEFINITION
        `,
      };
      const models = await runGenerator(generator, options);
      expect(models).toMatchSnapshot();
    });

    test('Dart list item nullability is opt-in, including on embedded types', async () => {
      const options: GenerateModelsOptions = {
        target: 'dart',
        schema: `
          type Game @model { id: ID!, tiles: [Tile] }
          type Tile { labels: [String] }
        `,
      };
      const legacy = await runGenerator(generator, options);
      expect(legacy['Game.dart']).toContain('List<Tile>? get tiles');
      expect(legacy['Game.dart']).toContain('.where((e) => e != null)');
      expect(legacy['Tile.dart']).toContain('List<String>? get labels');
      expect(await runGenerator(generator, { ...options, preserveDartListNullability: false })).toEqual(legacy);

      const enabled = await runGenerator(generator, { ...options, preserveDartListNullability: true });
      expect(enabled['Game.dart']).toContain('List<Tile?>? get tiles');
      expect(enabled['Tile.dart']).toContain('List<String?>? get labels');
      const overrides = { ...options, handleListNullabilityTransparently: false };
      expect(await runGenerator(generator, overrides)).toEqual(legacy);
      expect(await runGenerator(generator, { ...overrides, preserveDartListNullability: true })).toEqual(enabled);
    });

    test('keeps Dart relationship lists unchanged', async () => {
      const options: GenerateModelsOptions = { target: 'dart', schema: readSchema('blog-model.graphql') };
      const legacy = await runGenerator(generator, options);
      expect(await runGenerator(generator, { ...options, preserveDartListNullability: true })).toEqual(legacy);
    });

    test('supports the identityPool auth provider with the default directives', async () => {
      const options: GenerateModelsOptions = {
        schema: `
          type Todo @model @auth(rules: [{ allow: public, provider: identityPool }]) {
            id: ID!
            content: String
          }`,
        target: 'introspection',
      };
      const models = await runGenerator(generator, options);
      const introspection = JSON.parse(Object.values(models)[0]);
      const authAttribute = introspection.models.Todo.attributes.find((attribute: { type: string }) => attribute.type === 'auth');
      expect(authAttribute.properties.rules).toEqual([
        { allow: 'public', provider: 'identityPool', operations: ['create', 'update', 'delete', 'read'] },
      ]);
    });
  });

targets.forEach(target => {
  test(`both generates generate the same basic ${target}`, async () => {
    const options: GenerateModelsOptions = {
      schema: readSchema('blog-model.graphql'),
      target,
    };
    const asyncGeneratorModels = await generateModels(options);
    const syncGeneratorModels = generateModelsSync(options);
    expect(asyncGeneratorModels).toEqual(syncGeneratorModels);
  });
});