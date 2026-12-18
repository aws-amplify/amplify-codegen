# AppSync model generator plugin

## TypeScript declarations

For projects that check library declarations without ambient types, the
minimum tested configuration is TypeScript 5.2.2 with `ESNext.Disposable` or
`ESNext`. GraphQL Tools references `Disposable` and `AsyncDisposable`.
An ES2022 target alone can still leave those names undefined, even with a
newer compiler. Add `ESNext.Disposable` to the libraries your project uses.

For example, an ES2022 browser project can use the following compiler options.

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "ESNext.Disposable"]
  }
}
```

This applies to projects importing this plugin or the generator wrapper's
declarations. Generating model files alone does not require changing the
application's TypeScript configuration.

## Checking the packages

From the repository root, run `yarn build` followed by `yarn test:packed-types`.
The check installs local npm tarballs into temporary projects and needs registry
access or a populated npm cache. The direct plugin fixture supplies
`@graphql-tools/apollo-engine-loader` for the type import in
`@graphql-codegen/plugin-helpers`. The wrapper declares its own loader dependency.
A standalone plugin installation with just GraphQL can still report a missing
loader declaration.

[TODO(#1014)](https://github.com/aws-amplify/amplify-codegen/pull/1014)
Remove the workspace shim at `src/types/disposable-compat.d.ts` and this note
when the repository moves from TypeScript 4.7.4 to 5.2.2. The shim is excluded
from the published package. The consumer library setting still applies.
