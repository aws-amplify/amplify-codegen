import { buildSchema } from 'graphql';
import { plugin, pluginSync } from '../plugin';

// Call the plugin directly. The preset supplies explicit maps, which would mask broken visitor defaults.
describe('Model scalar defaults', () => {
  const schema = buildSchema(/* GraphQL */ `
    directive @model on OBJECT
    scalar AWSDate
    scalar AWSTime
    scalar AWSDateTime
    scalar AWSTimestamp

    type Sample @model {
      id: ID!
      label: String
      day: AWSDate!
      time: AWSTime
      scheduled: AWSDateTime
      stamp: AWSTimestamp
      count: Int!
      value: Float
      days: [AWSDate!]!
      stamps: [AWSTimestamp]
      counts: [Int]
      values: [Float!]!
    }
  `);

  it('uses Dart temporal and numeric conversions without scalar overrides', () => {
    const output = pluginSync(schema, [], { target: 'dart' });
    expect(output).toContain("amplify_core.TemporalDate.fromString(json['day'])");
    expect(output).toContain("amplify_core.TemporalTime.fromString(json['time'])");
    expect(output).toContain("amplify_core.TemporalDateTime.fromString(json['scheduled'])");
    expect(output).toContain("amplify_core.TemporalTimestamp.fromSeconds(json['stamp'])");
    expect(output).toMatch(/_count = .*\.toInt\(\)/);
    expect(output).toMatch(/_value = .*\.toDouble\(\)/);
    expect(output).toContain('_scheduled!.format()');
    expect(output).toContain("'day': _day?.format()");
    expect(output).toContain("'stamp': _stamp?.toSeconds()");
    expect(output).toContain('amplify_core.TemporalDate.fromString(e)');
    expect(output).toContain('amplify_core.TemporalTimestamp.fromSeconds(e)');
    expect(output).toMatch(/_counts = .*\.toInt\(\)/);
    expect(output).toMatch(/_values = .*\.toDouble\(\)/);
    expect(output).toContain("'days': _days?.map((e) => e.format()).toList()");
    expect(output).toContain("'stamps': _stamps?.map((e) => e.toSeconds()).toList()");
  });

  it('keeps Dart strings and IDs intact when temporal fields use primitive outputs', () => {
    const scalars = Object.freeze({
      AWSDate: 'String',
      AWSTime: 'String',
      AWSDateTime: Object.freeze({ input: 'DateInput', output: 'String' }),
      AWSTimestamp: Object.freeze({ input: 'TimestampInput', output: 'int' }),
    });
    const output = pluginSync(schema, [], Object.freeze({ target: 'dart', scalars }));
    expect(output).toContain("id = json['id'],");
    expect(output).toContain("_label = json['label'],");
    expect(output).toContain("_day = json['day'],");
    expect(output).toContain("_days = json['days']?.cast<String>()");
    expect(output).toContain("'id': id, 'label': _label, 'day': _day");
    expect(output).toMatch(/_stamp = .*\.toInt\(\)/);
    expect(output).toMatch(/_stamps = .*\.toInt\(\)/);
    expect(output).toMatch(/_count = .*\.toInt\(\)/);
    expect(output).not.toMatch(/\.(fromString|fromSeconds|format|toSeconds)\(/);
  });

  it('converts Dart numbers to the requested type when several scalars share it', () => {
    const output = pluginSync(schema, [], { target: 'dart', scalars: { AWSTimestamp: 'double', Int: 'double' } });
    expect(output).toMatch(/_stamp = .*\.toDouble\(\)/);
    expect(output).toMatch(/_count = .*\.toDouble\(\)/);
    expect(output).toMatch(/_value = .*\.toDouble\(\)/);
    expect(output).toMatch(/_values = .*\.toDouble\(\)/);
    expect(output).not.toMatch(/\.(fromSeconds|toSeconds|toInt)\(/);
  });

  it('keeps the wire format of each temporal scalar even when they share a custom Dart class', () => {
    const output = pluginSync(schema, [], { target: 'dart', scalars: { AWSDate: 'Moment', AWSTimestamp: 'Moment' } });
    expect(output).toContain("Moment.fromString(json['day'])");
    expect(output).toContain("Moment.fromSeconds(json['stamp'])");
    expect(output).toContain('Moment.fromString(e)');
    expect(output).toContain('Moment.fromSeconds(e)');
    expect(output).toContain("'day': _day?.format()");
    expect(output).toContain("'stamp': _stamp?.toSeconds()");
    expect(output).toContain("'stamps': _stamps?.map((e) => e.toSeconds()).toList()");
    expect(output).toContain('_day!.format()');
    expect(output).toContain('_stamp!.toString()');
  });

  it('preserves required and optional Swift types for temporal and numeric fields and lists', () => {
    const output = pluginSync(schema, [], { target: 'swift', handleListNullabilityTransparently: true });
    const fields = String(output)
      .split('\n')
      .map(line => line.trim());
    expect(fields).toContain('public var day: Temporal.Date');
    expect(fields).toContain('public var time: Temporal.Time?');
    expect(fields).toContain('public var scheduled: Temporal.DateTime?');
    expect(fields).toContain('public var stamp: Int?');
    expect(fields).toContain('public var count: Int');
    expect(fields).toContain('public var value: Double?');
    expect(fields).toContain('public var days: [Temporal.Date]');
    expect(fields).toContain('public var stamps: [Int?]?');
    expect(fields).toContain('public var values: [Double]');
  });

  it.each(['dart', 'swift'])('uses output types from frozen partial %s overrides and preserves the defaults', async target => {
    const options = { target, handleListNullabilityTransparently: true };
    const defaults = pluginSync(schema, [], options);
    const scalars = Object.freeze({ AWSDate: 'CustomDate', AWSTime: Object.freeze({ input: 'TimeInput', output: 'TimeOutput' }) });
    const config = Object.freeze({ ...options, scalars });
    const output = pluginSync(schema, [], config);
    expect(output).toContain(target === 'dart' ? 'CustomDate.fromString(e)' : 'public var days: [CustomDate]');
    expect(output).toContain(target === 'dart' ? "TimeOutput.fromString(json['time'])" : 'public var time: TimeOutput?');
    expect(output).not.toContain('TimeInput');
    expect(output).toContain(target === 'dart' ? 'amplify_core.TemporalDateTime' : 'Temporal.DateTime');
    expect(await plugin(schema, [], config)).toBe(output);
    expect(pluginSync(schema, [], options)).toBe(defaults);
  });
});
