import { buildSchema, GraphQLSchema, parse, visit } from 'graphql';
import { validateTs } from '@graphql-codegen/testing';
import { DefaultDirectives } from '@aws-amplify/graphql-directives';
import { TYPESCRIPT_SCALAR_MAP } from '../../scalars';
import { scalars } from '../../scalars/supported-scalars';
import { AppSyncModelTypeScriptVisitor } from '../../visitors/appsync-typescript-visitor';

const directives = DefaultDirectives.map(directive => directive.definition).join('\n');

const buildSchemaWithDirectives = (schema: String): GraphQLSchema => {
  return buildSchema([schema, directives, scalars].join('\n'));
};
const getVisitor = (schema: string): AppSyncModelTypeScriptVisitor => {
  const ast = parse(schema);
  const builtSchema = buildSchemaWithDirectives(schema);
  const visitor = new AppSyncModelTypeScriptVisitor(
    builtSchema,
    { directives, target: 'typescript', scalars: TYPESCRIPT_SCALAR_MAP, codegenVersion: '3.3.4' },
    {},
  );
  visit(ast, { leave: visitor });
  return visitor;
};

describe('TypeScript visitor', () => {
  test('uses default scalars when codegenVersion and scalar overrides are omitted', () => {
    const schema = 'type Product { name: String! }';
    const visitor = new AppSyncModelTypeScriptVisitor(buildSchema(schema), { target: 'typescript' }, {});
    visit(parse(schema), { leave: visitor });
    expect(visitor.config.codegenVersion).toBeUndefined();
    expect(visitor.generate()).toContain('readonly name: string;');
  });

  test('normalizes string overrides and uses the output type for custom scalars', () => {
    const schema = /* GraphQL */ `
      scalar Money
      scalar DateTime
      type Product {
        price: Money!
        history: [Money]
        updates: [DateTime!]!
      }
    `;
    const visitor = new AppSyncModelTypeScriptVisitor(
      buildSchema(schema),
      { target: 'typescript', scalars: { Money: 'Decimal', DateTime: { input: 'string', output: 'Date' } } },
      {},
    );
    visit(parse(schema), { leave: visitor });
    expect(visitor.scalars.Money).toEqual({ input: 'Decimal', output: 'Decimal' });
    const output = visitor.generate();
    expect(output).toContain('readonly price: Decimal;');
    expect(output).toContain('readonly history?: (Decimal | null)[] | null;');
    expect(output).toContain('readonly updates: Date[];');
  });

  test('falls back to the default type for a declared scalar without a mapping', () => {
    const schema = 'scalar Money type Product { price: Money! }';
    const visitor = new AppSyncModelTypeScriptVisitor(buildSchema(schema), { target: 'typescript', scalars: {} }, {});
    visit(parse(schema), { leave: visitor });
    expect(visitor.generate()).toContain('readonly price: any;');
  });

  test('reports the name of an unknown scalar lookup', () => {
    class TestVisitor extends AppSyncModelTypeScriptVisitor {
      lookup(name: string) {
        return this.getScalarType(name);
      }
    }
    const visitor = new TestVisitor(buildSchema('type Product { name: String! }'), { target: 'typescript' }, {});
    expect(() => visitor.lookup('MissingScalar')).toThrow('Unknown scalar MissingScalar');
  });

  test('singular enum', () => {
    const schema = /* GraphQL */ `
      enum Frequency {
        YEARLY
        WEEKLY
      }

      type Recurrence {
        frequency: Frequency!
      }
    `;
    const visitor = getVisitor(schema);
    expect(visitor.generate()).toMatchSnapshot();
  });

  test('list enum', () => {
    const schema = /* GraphQL */ `
      enum DayOfWeek {
        MONDAY
        TUESDAY
        WEDNESDAY
        THURSDAY
        FRIDAY
        SATURDAY
        SUNDAY
      }

      type Recurrence {
        daysOfWeek: [DayOfWeek!]!
      }
    `;
    const visitor = getVisitor(schema);
    expect(visitor.generate()).toMatchSnapshot();
  });
});
