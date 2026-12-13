# Reproduce the v1.18.0 release review

The production inputs are npm `is-kit@1.17.2` and Git commit
`8a42c9deda6a5297d7b3075db8d699d29d255d3a`. Keep the artifact files in the
investigation worktree and build a second worktree at the candidate commit.
Run the commands below from the investigation worktree with Node 22.23.4 and
pnpm 11.2.2 on PATH. The artifact manifest still reports 1.17.2 in both cases.
Reproduction does not require a publish or tag.

```bash
fixtures="$PWD/research/v1.18.0-final-release"
scratch="$(mktemp -d)"
export npm_config_cache="$scratch/npm-cache"
candidate=8a42c9deda6a5297d7b3075db8d699d29d255d3a
git worktree add --detach "$scratch/source" "$candidate"
mkdir -p "$scratch"/{baseline,candidate,baseline-consumer,candidate-consumer}
npm pack is-kit@1.17.2 --pack-destination "$scratch/baseline"
(
  cd "$scratch/source"
  pnpm install --frozen-lockfile
  pnpm build
  npm pack --pack-destination "$scratch/candidate"
)
for artifact in baseline candidate; do
  consumer="$scratch/$artifact-consumer"
  printf '%s\n' '{"name":"release-consumer","private":true,"type":"module"}' > "$consumer/package.json"
  npm --prefix "$consumer" install --ignore-scripts --no-audit --no-fund \
    "$scratch/$artifact/is-kit-1.17.2.tgz" @standard-schema/spec@1.1.0
  cp "$fixtures"/{runtime.mjs,standard-schema.mts,legacy-inline.ts} "$consumer/"
done
node "$scratch/baseline-consumer/runtime.mjs"
node "$scratch/candidate-consumer/runtime.mjs" --check
node "$fixtures/inspect-exports.mjs" "$scratch/baseline-consumer" \
  "$scratch/candidate-consumer" "$scratch/source/node_modules/typescript/lib/typescript.js"

for artifact in baseline candidate; do
  (
    cd "$scratch/$artifact-consumer"
    node "$scratch/source/node_modules/typescript/bin/tsc" --strict \
      --target ES2022 --module NodeNext standard-schema.mts legacy-inline.ts
    node standard-schema.mjs
  )
done

cp "$fixtures"/{check-edges.ts,phantom-metadata.ts} "$scratch/candidate-consumer/"
(
  cd "$scratch/candidate-consumer"
  node "$scratch/source/node_modules/typescript/bin/tsc" --strict \
    --target ES2022 --module NodeNext check-edges.ts phantom-metadata.ts
  node phantom-metadata.js
)
npm --prefix "$scratch/candidate-consumer" install --ignore-scripts --no-audit --no-fund \
  @tanstack/react-form@1.33.6 @types/react@19
node "$fixtures/docs-examples.mjs" "$scratch/source" "$scratch/candidate-consumer" \
  "$scratch/source/node_modules/typescript/lib/typescript.js" --with-context
node "$fixtures/measure.mjs" "$scratch/baseline-consumer" "$scratch/candidate-consumer" \
  "$scratch/source/node_modules/.pnpm/rolldown@1.2.8/node_modules/rolldown/dist/index.mjs"
```

The documentation runner supplies minimal application declarations for the unchanged
API-client excerpt when it receives `--with-context`. TanStack Form is a
temporary fixture dependency. The numeric false-branch script intentionally throws
on both packages. The phantom metadata script intentionally logs an invalid
success type. Runtime checks are repeatable on Node 24.22.1.

Use the candidate checkout for the repository matrix, with Deno 2.9.8 on PATH.

```bash
pnpm lint
pnpm build
pnpm test --runInBand
pnpm test:types
for version in 5.4 5.5 5.6 5.7 5.8 5.9 6.0 7.0; do
  pnpm test:typescript-compat "$version" || break
done
pnpm test:package
pnpm test:package:vlt
deno run --no-lock --no-check --sloppy-imports \
  --config tests/deno-smoke/deno.json tests/deno-smoke.ts
deno run --no-lock --check --sloppy-imports \
  --config tests/deno-smoke/deno.json "$fixtures/deno-checks.ts"
npx --yes jsr publish --dry-run --allow-slow-types
pnpm --filter ./docs test:examples
```

Repeat `pnpm test:package` on Node 24.22.1. The TypeScript matrix runs both
`exactOptionalPropertyTypes` settings, with consumer, producer and downstream
projects per setting. The published package can be checked independently with
the packed legacy source fixture, adapters and old-to-new assignments below.

For the #562 reproductions, copy `legacy.ts` and
`repros/legacy-adapters.ts` from the
[#561 fixtures](https://github.com/necoz-oss/is-kit/tree/378a05b3d519f7589a7a441a373675b8dfa45245/research/check-integration)
into each consumer. Copy `substitution.ts` into both and
`cross-assignment.ts` and `safe-parse-witness.ts` into the candidate consumer from the
[#562 fixtures](https://github.com/necoz-oss/is-kit/tree/5aeb044b1d650043ac7baf56ba62d20d222c7114/research/check-callable-compatibility).
For those cross-package fixtures copy the installed published package to
`candidate-consumer/node_modules/legacy-kit` and change only that temporary
copy's `package.json` name to `legacy-kit`. The two independent declarations
then have different package identities even though both versions are 1.17.2.
Run the following type-check command in the relevant consumer, replacing
`5.4.5` with each compiler and `true` with both optional property settings.

```bash
npx --yes --package typescript@5.4.5 tsc --strict --noUncheckedIndexedAccess \
  --target ES2022 --module NodeNext --exactOptionalPropertyTypes true \
  --noEmit legacy.ts
```

Substitute each fixture filename to see the individual outcome. The expected
candidate adapter and cross-assignment failures concern `and` and
`safeParseWith`. Emit and run the candidate witness by dropping `--noEmit`.
The witness deliberately returns a string under a numeric success type.

The runtime and measurement harnesses reuse the earlier [#561 investigation fixtures](https://github.com/necoz-oss/is-kit/tree/378a05b3d519f7589a7a441a373675b8dfa45245/research/check-integration).
