# AppSync model generator plugin

## Dart list nullability

Set `preserveDartListNullability: true` to keep null elements in scalar,
enum and embedded object lists when the GraphQL schema allows them. The
default is `false` so existing clients can regenerate without changing types.
This option is independent of `handleListNullabilityTransparently`. It leaves
model relationships such as `@hasMany` unchanged.

```ts
import { generateModels } from '@aws-amplify/graphql-generator';

const files = await generateModels({
  schema: 'type Game @model { id: ID!, tags: [String] }',
  target: 'dart',
  preserveDartListNullability: true,
});
```

The same option works with `generateModelsSync` and the Dart plugin config.
For Gen 1 Flutter projects, pass
`--feature-flag:codegen.preserveDartListNullability true` to
`amplify codegen models`. For Gen 2 schemas use the generator API above.
The Gen 2 `ampx` model generator currently does not forward this option.

| GraphQL | Dart getter with the option enabled | Can clear the list |
| --- | --- | --- |
| `[String]` | `List<String?>?` | Yes |
| `[String]!` | `List<String?>` | No |
| `[String!]` | `List<String>?` | Yes |
| `[String!]!` | `List<String>` | No |

When opting in, regenerate the models and update callers that assume every
item is present. For example, use `game.tags?.map((tag) => tag?.trim())` to
keep indexes aligned. In `copyWithModelFieldValues`, omit a field to keep it
or use `const ModelFieldValue.value(null)` to clear an optional list.
Unknown enum names still fail decoding. A custom `dynamic` mapping uses
`Object` for non-null elements.

Run `bash scripts/test-dart-lists.sh` after `yarn build` from the repository
root to exercise both modes with Dart 3.13 or later. Pass `--offline` if
the Dart packages are cached.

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

## Upgrading the plugin

If you have an existing lockfile, refresh the Immutable dependency used by
`@ardatan/relay-compiler` 13. Relay 13.0.1 accepts `immutable@^5.1.5`, so a
plugin upgrade can retain 5.1.5 through 5.1.7. Check the Relay 13 path with
`npm ls @ardatan/relay-compiler immutable --all`. With Yarn Classic, use
`yarn why immutable` and `yarn list --pattern 'relay-compiler|immutable'`.
Verify that Relay 13 resolves to Immutable 5.1.8 or later in the 5.x line.
Review any application pins or overrides that prevent the update. Other
Relay versions can require a different major of Immutable.

A declared custom scalar without a mapping still falls back to `any` in
TypeScript. Looking up a name absent from the scalar table now throws
`Unknown scalar <name>`.

## Checking the packages

From the repository root, run `yarn build` followed by `yarn test:packed-types`.
Linux CI runs the same check after the unit tests. It installs local npm
tarballs into temporary projects and needs registry access or a populated npm
cache. The direct plugin fixture supplies
`@graphql-tools/apollo-engine-loader` for the type import in
`@graphql-codegen/plugin-helpers`. The wrapper declares that type itself.
A standalone plugin installation with just GraphQL can still report a missing
loader declaration.

[TODO(#1014)](https://github.com/aws-amplify/amplify-codegen/pull/1014)
Remove the workspace shim at `src/types/disposable-compat.d.ts` and this note
when the repository moves from TypeScript 4.7.4 to 5.2.2. The shim is excluded
from the published package. The consumer library setting still applies.
