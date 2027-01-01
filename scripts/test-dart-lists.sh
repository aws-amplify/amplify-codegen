#!/usr/bin/env bash
set -euo pipefail

# Run after yarn build. Generate both client versions outside the workspace.
cd "$(dirname "$0")/.."
tmp=$(mktemp -d "${TMPDIR:-/tmp}/amplify-dart-lists.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT

node - "$tmp" <<'JS'
const fs = require('fs');
const path = require('path');
const { generateModelsSync } = require('./packages/graphql-generator/lib');
const schema = `
  enum Color { RED BLUE }
  type Tile { label: String! }
  type Game @model {
    id: ID!
    names: [String]
    scores: [Int]!
    dates: [AWSDate]
    times: [AWSTimestamp]
    colors: [Color]
    tiles: [Tile]
    dense: [String!]
    strict: [Tile!]!
  }
`;
for (const [dir, options] of [['legacy', {}], ['enabled', { preserveDartListNullability: true }]]) {
  const out = path.join(process.argv[2], dir);
  fs.mkdirSync(out);
  const files = generateModelsSync({ schema, target: 'dart', ...options });
  for (const [name, content] of Object.entries(files)) fs.writeFileSync(path.join(out, name), content);
}
JS

cd "$tmp"
cat > pubspec.yaml <<'YAML'
name: dart_list_tests
publish_to: none
environment:
  sdk: ^3.13.0
dependencies:
  amplify_core: 2.17.0
  collection: ^1.19.1
YAML
dart pub get "$@"

cat > check.dart <<'DART'
import 'dart:convert';
import 'package:collection/collection.dart';
import 'package:amplify_core/amplify_core.dart' show AmplifyCodeGenModelException;
import 'legacy/ModelProvider.dart' as legacy;
import 'enabled/ModelProvider.dart';

void check(bool ok, String field) {
  if (!ok) throw StateError(field);
}

void main() {
  final old = legacy.Game(id: '1', names: ['Ada'], scores: [], strict: []);
  final List<String>? oldNames = old.names;
  check(oldNames?.first == 'Ada', 'legacy getter');

  final tile = {'label': 'A'};
  final data = <String, dynamic>{
    'id': '1',
    'names': ['Ada', null, null, 'Jo'],
    'scores': [null, 1, null],
    'dates': ['2024-02-29', null],
    'times': [null, 0],
    'colors': ['RED', null, 'BLUE'],
    'tiles': [tile, null, tile],
    'dense': ['a'],
    'strict': [],
  };
  final game = Game.fromJson(jsonDecode(jsonEncode(data)));
  final List<String?>? names = game.names;
  check(names![1] == null && names[3] == 'Jo', 'nullable getter');
  final saved = jsonDecode(jsonEncode(game.copyWith().toJson()));
  for (final entry in data.entries) {
    check(const DeepCollectionEquality().equals(saved[entry.key], entry.value), entry.key);
  }
  final wrapped = Game.fromJson({...data, 'tiles': [null, {'serializedData': tile}]});
  check(wrapped.tiles!.first == null && wrapped.tiles![1]!.label == 'A', 'wrapped tile');
  final cleared = game.copyWithModelFieldValues(dense: const ModelFieldValue.value(null));
  check(cleared.dense == null && game.dense!.single == 'a' && cleared.scores[1] == 1, 'clear vs omit');

  for (final invalid in ['dense', 'strict', 'colors']) {
    try {
      final value = invalid == 'colors' ? ['UNKNOWN'] : [null];
      // Force lazy casts to read every item.
      jsonEncode(Game.fromJson({...data, invalid: value}).toJson());
    } on TypeError {
      if (invalid == 'strict') rethrow;
      continue;
    } on AmplifyCodeGenModelException {
      if (invalid != 'strict') rethrow;
      continue;
    }
    throw StateError('Accepted invalid $invalid');
  }
}
DART
dart check.dart
