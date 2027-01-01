import { Source } from 'graphql';
import { Target as GraphqlTypesGeneratorTarget } from '@aws-amplify/graphql-types-generator';
import { Target as AppsyncModelgenPluginTarget } from '@aws-amplify/appsync-modelgen-plugin';

export type ModelsTarget = AppsyncModelgenPluginTarget;
export type StatementsTarget = 'javascript' | 'graphql' | 'flow' | 'typescript' | 'angular';
export type TypesTarget = GraphqlTypesGeneratorTarget;

export type FileExtension = 'js' | 'graphql' | 'ts';

export type GenerateTypesOptions = {
  schema: string;
  target: TypesTarget;
  queries: string | Source[];
  introspection?: boolean;
  multipleSwiftFiles?: boolean; // only used when target is swift
  amplifyJsLibraryVersion?: number; // only used when target is angular
};

export type GenerateModelsOptions = {
  schema: string;
  target: ModelsTarget;
  directives?: string;
  isDataStoreEnabled?: boolean;

  // feature flags
  generateIndexRules?: boolean;
  emitAuthProvider?: boolean;
  useExperimentalPipelinedTransformer?: boolean;
  transformerVersion?: number;
  respectPrimaryKeyAttributesOnConnectionField?: boolean;
  improvePluralization?: boolean;
  generateModelsForLazyLoadAndCustomSelectionSet?: boolean;
  addTimestampFields?: boolean;
  handleListNullabilityTransparently?: boolean;
  /** Opt in to schema-defined item and list nullability for Dart value lists. */
  preserveDartListNullability?: boolean;
};

export type GenerateStatementsOptions = {
  schema: string;
  target: StatementsTarget;
  maxDepth?: number;
  typenameIntrospection?: boolean;
  relativeTypesPath?: string;
};

export type GeneratedOutput = {
  [filepath: string]: string;
};
