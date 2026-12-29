import generate from '@babel/generator';
import { GraphQLEnumType, GraphQLInputObjectType, GraphQLList, GraphQLNonNull, GraphQLString } from 'graphql';
import { FlowGenerator } from '../../src/flow-modern/language';

describe('Flow Modern descriptions', () => {
  const generator = new FlowGenerator({ useFlowExactObjects: false });

  function renderTypes(description?: string | null) {
    const status = new GraphQLEnumType({ name: 'Status', description, values: { READY: {}, BUSY: {} } });
    const filter = new GraphQLInputObjectType({
      name: 'Filter',
      description,
      fields: { statuses: { type: new GraphQLList(new GraphQLNonNull(status)) }, name: { type: GraphQLString } },
    });
    const field = { name: 'status', description, annotation: generator.typeAnnotationFromGraphQLType(status) };

    return {
      enumeration: generate(generator.enumerationDeclaration(status)).code,
      input: generate(generator.inputObjectDeclaration(filter)).code,
      object: generate(generator.typeAliasObject('Result', [field])).code,
    };
  }

  test.each([undefined, null, ''])('omits comments when the description is %p', description => {
    const { enumeration, input, object } = renderTypes(description);

    expect(enumeration).toBe('export type Status = "READY" | "BUSY";');
    expect(input).toMatch(/^type Filter =/);
    expect(input).toContain('statuses: ?Status[]');
    expect(input).toContain('name: ?string');
    expect(object).toContain('status: ?Status');
    expect(object).not.toContain('//');
  });

  test('preserves leading type comments and trailing field comments', () => {
    const { enumeration, input, object } = renderTypes('Availability');

    expect(enumeration).toContain('// Availability\nexport type Status =');
    expect(input).toContain('// Availability\ntype Filter =');
    expect(object).toContain('status: ?Status // Availability');
  });
});
