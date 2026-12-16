import { NormalizedScalarsMap } from '@graphql-codegen/visitor-plugin-common';
import { AMPLIFY_CORE_PREFIX } from '../configs/dart-config';

// The visitor defaults require separate input/output types. Keep preset values as strings.
const normalizeScalarMap = (scalarTypes: Record<string, string>): NormalizedScalarsMap => {
  const normalizedScalars: NormalizedScalarsMap = {};
  Object.entries(scalarTypes).forEach(([scalarName, scalarType]) => {
    normalizedScalars[scalarName] = {
      input: scalarType,
      output: scalarType,
    };
  });
  return normalizedScalars;
};

export const JAVA_SCALAR_MAP: Record<string, string> = {
  ID: 'String',
  String: 'String',
  Int: 'Integer',
  Float: 'Double',
  Boolean: 'Boolean',
  AWSDate: 'Temporal.Date',
  AWSDateTime: 'Temporal.DateTime',
  AWSTime: 'Temporal.Time',
  AWSTimestamp: 'Temporal.Timestamp',
  AWSEmail: 'String',
  AWSJSON: 'String',
  AWSURL: 'String',
  AWSPhone: 'String',
  AWSIPAddress: 'String',
};

// Package that needs to be imported when using the types
export const JAVA_TYPE_IMPORT_MAP: Record<string, string> = {
  'Temporal.DateTime': 'com.amplifyframework.core.model.temporal.Temporal',
  'Temporal.Date': 'com.amplifyframework.core.model.temporal.Temporal',
  'Temporal.Time': 'com.amplifyframework.core.model.temporal.Temporal',
  'Temporal.Timestamp': 'com.amplifyframework.core.model.temporal.Temporal',
};

export const SWIFT_SCALAR_MAP: Record<string, string> = {
  ID: 'String',
  String: 'String',
  Int: 'Int',
  Float: 'Double',
  Boolean: 'Bool',
  AWSDate: 'Temporal.Date',
  AWSTime: 'Temporal.Time',
  AWSDateTime: 'Temporal.DateTime',
  AWSTimestamp: 'Int',
  AWSEmail: 'String',
  AWSJSON: 'String',
  AWSURL: 'String',
  AWSPhone: 'String',
  AWSIPAddress: 'String',
};

export const TYPESCRIPT_SCALAR_MAP: Record<string, string> = {
  ID: 'string',
  String: 'string',
  Int: 'number',
  Float: 'number',
  Boolean: 'boolean',
  AWSDate: 'string',
  AWSDateTime: 'string',
  AWSTime: 'string',
  AWSTimestamp: 'number',
  AWSEmail: 'string',
  AWSJSON: 'string',
  AWSURL: 'string',
  AWSPhone: 'string',
  AWSIPAddress: 'string',
};

export const METADATA_SCALAR_MAP: Record<string, string> = {
  ID: 'ID',
  Boolean: 'Boolean',
  String: 'String',
  AWSDate: 'AWSDate',
  AWSTime: 'AWSTime',
  AWSDateTime: 'AWSDateTime',
  AWSEmail: 'AWSEmail',
  AWSJSON: 'AWSJSON',
  AWSURL: 'AWSURL',
  AWSPhone: 'AWSPhone',
  AWSIPAddress: 'AWSIPAddress',
  Int: 'Int',
  Float: 'Float',
  AWSTimestamp: 'AWSTimestamp',
};

export const DART_SCALAR_MAP: Record<string, string> = {
  ID: 'String',
  String: 'String',
  Int: 'int',
  Float: 'double',
  Boolean: 'bool',
  AWSDate: `${AMPLIFY_CORE_PREFIX}.TemporalDate`,
  AWSDateTime: `${AMPLIFY_CORE_PREFIX}.TemporalDateTime`,
  AWSTime: `${AMPLIFY_CORE_PREFIX}.TemporalTime`,
  AWSTimestamp: `${AMPLIFY_CORE_PREFIX}.TemporalTimestamp`,
  AWSEmail: 'String',
  AWSJSON: 'String',
  AWSURL: 'String',
  AWSPhone: 'String',
  AWSIPAddress: 'String',
};

export const DART_DEFAULT_SCALARS = normalizeScalarMap(DART_SCALAR_MAP);
export const SWIFT_DEFAULT_SCALARS = normalizeScalarMap(SWIFT_SCALAR_MAP);
