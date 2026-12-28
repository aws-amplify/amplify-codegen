// @graphql-codegen/plugin-helpers imports ApolloEngineOptions from
// @graphql-tools/apollo-engine-loader in its type declarations but does not
// depend on that package. This package never loads schemas from Apollo Engine,
// so it declares the one type here instead of installing the loader and its
// fetch dependencies. When a consumer installs the real loader, TypeScript
// resolves the package and this ambient declaration is not used.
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
