// @graphql-codegen/plugin-helpers imports ApolloEngineOptions from
// @graphql-tools/apollo-engine-loader in its type declarations but does not
// depend on that package. This package never loads schemas from Apollo Engine,
// so it declares the one type here instead of installing the loader and its
// fetch dependencies. TypeScript checks ambient module declarations before
// node_modules, so this declaration is used even when a consumer installs the
// real loader. Keep its fields in sync with ApolloEngineOptions in
// @graphql-tools/apollo-engine-loader.
declare module '@graphql-tools/apollo-engine-loader' {
  import { BaseLoaderOptions } from '@graphql-tools/utils';

  export interface ApolloEngineOptions extends BaseLoaderOptions {
    engine: {
      endpoint?: string;
      apiKey: string;
    };
    graph: string;
    variant: string;
    headers?: Record<string, string>;
  }
}
