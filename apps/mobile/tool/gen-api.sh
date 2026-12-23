#!/usr/bin/env bash
# Rewrites packages/ankitmart_api (the API client and its models) from apps/api/openapi.json.
# Needs Docker and Flutter. Run it with `pnpm gen:dart` after `pnpm gen:openapi`.
set -euo pipefail
cd "$(dirname "$0")/.."
out=packages/ankitmart_api
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

# Two things the generator gets wrong: it makes an empty class out of "a phone number, or an empty
# string" (both are strings), and it sends a calendar date (2026-12-19) with a time, which the API
# refuses. Both become plain strings.
node -e '
  const fs = require("node:fs");
  const simplify = (node) => {
    if (Array.isArray(node)) return node.map(simplify);
    if (!node || typeof node !== "object") return node;
    if (node.anyOf?.every((option) => option.type === "string")) return { type: "string" };
    if (node.type === "string" && node.format === "date") return { ...node, format: undefined };
    return Object.fromEntries(Object.entries(node).map(([key, value]) => [key, simplify(value)]));
  };
  const spec = JSON.parse(fs.readFileSync("../api/openapi.json", "utf8"));
  fs.writeFileSync(process.argv[1], JSON.stringify(simplify(spec)));
' "$work/openapi.json"
chmod 755 "$work"

docker run --rm -u "$(id -u):$(id -g)" -v "$work:/work:z" \
  openapitools/openapi-generator-cli:v7.17.0 generate \
  -i /work/openapi.json -g dart-dio -o /work/out \
  --global-property=apiDocs=false,modelDocs=false,apiTests=false,modelTests=false \
  --additional-properties=pubName=ankitmart_api,serializationLibrary=json_serializable,enumUnknownDefaultCase=true,skipCopyWith=true \
  > "$work/log" 2>&1 || { cat "$work/log"; exit 1; }

mkdir -p "$out"
rm -rf "$out/lib"
cp -r "$work/out/lib" "$out/lib"
# It also leaves out the "const" of an empty default list, which doesn't compile.
sed -i 's/ = \[\],/ = const [],/' "$out"/lib/src/model/*.dart
(cd "$out" && dart pub get && dart run build_runner build)
dart format "$out/lib" > /dev/null
