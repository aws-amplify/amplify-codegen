#!/usr/bin/env bash
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)
tmp=$(mktemp -d "${TMPDIR:-/tmp}/amplify-packed-types.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT

# Use separate installs outside the workspace so hoisted packages and @types
# cannot satisfy missing declarations in a tarball.
cd "$tmp"
pack() {
  local package=$1
  if [[ ! -f "$root/packages/$package/lib/index.d.ts" ]]; then
    echo "Build the workspace with yarn build before testing $package." >&2
    exit 1
  fi
  npm pack --ignore-scripts --silent "$root/packages/$package"
}
plugin="$PWD/$(pack appsync-modelgen-plugin)"
wrapper="$PWD/$(pack graphql-generator)"

check_consumer() (
  name=$1
  shift
  mkdir "$name"
  cd "$name"
  echo '{"name":"packed-types-test","private":true}' > package.json
  cat > consumer.ts
  npm install --ignore-scripts --no-audit --no-fund --no-package-lock \
    typescript@5.2.2 graphql@15.11.0 "$plugin" "$@"
  if [[ "$name" == wrapper ]]; then
    # Installing the plugin explicitly can mask a missing wrapper dependency.
    # A nested registry copy would silently test the wrong plugin.
    node -e '
      const assert = require("assert");
      const wrapper = "@aws-amplify/graphql-generator";
      const fromWrapper = require("module").createRequire(require.resolve(wrapper));
      const plugin = "@aws-amplify/appsync-modelgen-plugin";
      const { dependencies } = require(wrapper + "/package.json");
      assert.ok(dependencies[plugin], "The wrapper must declare " + plugin);
      assert.strictEqual(fromWrapper.resolve(plugin), require.resolve(plugin));
      // The wrapper declares the loader type itself, so the declarations must
      // compile with no loader installed.
      assert.throws(() => require.resolve("@graphql-tools/apollo-engine-loader/package.json"));
    '
  fi
  echo "Checking $name declarations"
  cat > tsconfig.json <<'JSON'
{
  "compilerOptions": {
    "strict": true,
    "noEmit": true,
    "skipLibCheck": false,
    "module": "Node16",
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "ESNext.Disposable"],
    "types": []
  },
  "files": ["consumer.ts"]
}
JSON
  ./node_modules/.bin/tsc -p tsconfig.json
)

# plugin-helpers references ApolloEngineOptions. Supply its types explicitly
# here, while the wrapper ships its own declaration of that type.
check_consumer plugin @graphql-tools/apollo-engine-loader@7.3.26 <<'TS'
import { addToSchema, AppSyncModelPluginConfig } from '@aws-amplify/appsync-modelgen-plugin';
const config: AppSyncModelPluginConfig = { directives: '' };
const schema: string = addToSchema(config);
TS

check_consumer wrapper "$wrapper" <<'TS'
import { generateModelsSync, GeneratedOutput } from '@aws-amplify/graphql-generator';
const output: GeneratedOutput = generateModelsSync({ schema: 'type Todo @model { id: ID! }', target: 'typescript' });
TS
