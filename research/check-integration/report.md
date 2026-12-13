# Check integration review for v1.18.0

## 1. Executive summary

**NOT READY — BLOCKING ISSUES FOUND**

The candidate preserves the verified runtime behavior and ordinary Guard and Refinement calls. Check is a boolean callable, leaves both control-flow branches intact, and exposes successful evidence through the parse result. The packed runtime has one new identity export. Existing single-import and Guard-only bundle fixtures have identical minified and gzipped sizes.

The v1.17.2 compatibility check failed for typed substitutes of `and` and `safeParseWith`. Guard-only forwarding adapters that previously satisfied the full exported function types no longer compile. This is a source compatibility blocker under the requirement to preserve previously supported Guard and Refinement usage. The review also found lost evidence or overload rejection for conditional Check unions, and a declaration emit failure when exporting a Check decorated with a generic helper. The review adds tests and reproductions without changing the shipped API or runtime.

## 2. Baseline and environment

| Item                        | Verified value                                                                                                                 |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Candidate                   | Fetched `origin/main` at `bf6ed64c5c155deec115e6708309cf537c916013`                                                            |
| Phase 2-A                   | #552 merged at `ca4453503cad827d001e75c139a121216c9024e0` on 2026-12-12 14:02 UTC                                              |
| Phase 2-B                   | #559 merged at the candidate SHA on 2026-12-13 05:10 UTC                                                                       |
| Pre-Check source            | `v1.17.2` at `cb82e966b7aa86d91fc5558f1fe0f2c3ff297590`                                                                        |
| Pre-Check consumer artifact | npm `is-kit@1.17.2`, tarball SHA-1 `c2065ee1064431aab40413639ff3db9a9778a02e`                                                  |
| Candidate consumer artifact | Local `npm pack` at candidate SHA, tarball SHA-1 `b7e879b18a6afa1370ccf35dd1d7c072f3be406e`. Its manifest still says `1.17.2`. |
| Review branch               | `test/check-v1.18-release-review` in an isolated worktree                                                                      |
| Host and tooling            | Linux x86-64, AMD Ryzen 9 7900, Node 22.23.4, pnpm 11.2.2, tsdown 0.23.0, Rolldown 1.2.8                                       |

The v1.17.2 tag build matched the published ESM, CJS, and `.d.ts` bytes. The two artifacts above were used for the independent consumer and benchmark comparisons. Checks ran with the pinned binaries first on `PATH` because the default development shell selected Node 26 through Vite Plus.

Reviewed the roadmap, the design proposal, both merged PRs, the candidate source and emitted declarations, package manifests, repository tests, and published authoring guidance. [#527](https://github.com/necoz-oss/is-kit/issues/527), [architecture proposal](https://github.com/necoz-oss/is-kit/blob/1f06361be95b852b0fa5f93de4fb2e3c745ab0cc/research/predicate-soundness/proposal.md), [#552](https://github.com/necoz-oss/is-kit/pull/552), [#559](https://github.com/necoz-oss/is-kit/pull/559).

## 3. Public API and backward compatibility

| Surface                                      | Result                                                                                                                                                                                                                                                     |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Check<A, B>`                                | Boolean call signature and a declaration-only, covariant successful output marker. Strict function parameter variance preserves the input domain. Direct calls leave the input type intact on both branches.                                               |
| `constraint(test)`                           | Opt-in factory. Returns the same callback and records its input bound as its output bound, even for callbacks declared as type predicates. Its boolean result supplies no narrower evidence.                                                               |
| `Guard<T>`, `Refinement<A,B>`, `Refine<A,B>` | Same emitted definitions and two-sided control-flow signatures. The `predicateToRefine` callback wrapper and declaration are unchanged.                                                                                                                    |
| `and`                                        | Legacy overloads retain their order relative to each other. Four overloads precede them to cover both operand positions and wider second-stage evidence. The verified direct legacy calls retain their behavior. Full-function substitution fails in P0-1. |
| `safeParse`                                  | Check overload exposes `ParseResult<B>`. `NoInfer<A>` prevents the value argument from widening the domain. The existing broadly callable boolean fallback returns `ParseResult<unknown>`. Conditional Check unions can reach this fallback.               |
| `safeParseWith`                              | Check overload returns `(value: A) => ParseResult<B>`. The old Guard and Refinement overloads remain in order. Full-function substitution fails in P0-1.                                                                                                   |
| Root, exports and Schema                     | Root type/import/require targets, CLI, package file paths, `sideEffects: false`, and zero runtime dependencies remain compatible. Standard Schema v1 adapter success, failure, and output type agree in both packages.                                     |

The declaration diff adds the private symbol, the Check type and export, `constraint`, and overloads for the three consuming functions. The independent direct-call fixture checks explicit one-, two-, and three-type-argument forms where available, contextual callback typing, legacy predicate branches, the boolean fallback and `Parameters`/`ReturnType` for all three overloaded functions. TypeScript's last-signature reflection remains the same. `GuardedOf<Check<…>>` is `never`. [Independent legacy fixture](legacy.ts), [packed Check fixture](../../tests/typescript-compatibility/check-integration.ts).

## 4. Adversarial type tests

The independent fixtures import the packed package in strict NodeNext projects. All eight compilers and both settings of `exactOptionalPropertyTypes` gave the same pass/fail results described below.

| Probe                                               | Result                                                                                                                                                                                                                                                                                                |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Direct invocation and parse branches                | No narrowing through a Check call. Parse success exposes the exact evidence and preserves readonly fields. Failure leaves the original union intact and provides no `value`.                                                                                                                          |
| Contravariance and `NoInfer`                        | Incompatible direct inputs, invalid parser widening, narrower callbacks on stage two, and explicit type arguments claiming unsupported evidence are rejected. A callback union with incompatible domains stays rejected.                                                                              |
| Plain booleans and assignability                    | Boolean callbacks cannot infer Check evidence in `constraint`, `and`, or either parser. `safeParse` falls back to `unknown` for a broad erased Check. `safeParseWith` rejects that erased callable. Neither Check nor Guard is directly assignable to the other.                                      |
| Literal, discriminated, optional and readonly types | A nullable discriminated union retains its complete domain while optional readonly fields are refined on success. A declared `number \| null \| undefined` callback domain is preserved even if its body rejects nullish inputs.                                                                      |
| `unknown`, `never`, wider and disjoint evidence     | Unknown stays unknown in a boolean constraint. A never-domain parser rejects real values. Wider second stages preserve the first success bound. Disjoint evidence resolves to `never` and still yields a Check.                                                                                       |
| Generic, overloaded and contextual callbacks        | A generic string predicate produces string evidence. A broad overload with union evidence works. A domain-specific overload can lose precision (P3-1). The contextually typed second callback sees its actual domain. Generic and overloaded parser factories preserve input and successful evidence. |
| Union and intersection evidence                     | A single `Check<A, B \| C>` works, and intersecting wider output with narrower first-stage evidence works. An inferred union of distinct Check values shows overload and inference gaps (P1-1).                                                                                                       |
| Declaration consumers                               | Direct Check exports and inferred parser exports emit successfully. A generic intersection decorator can make the inferred exported Check unnameable (P1-2).                                                                                                                                          |

### Existing trust limits

- An incomplete caller predicate can narrow falsely on failure. Both packs compile the legacy `isPositive` and `predicateToRefine` examples and throw on a negative number when the failure branch treats it as a string. Check preserves the input type on failure but still consumes upstream **successful** claims. A dishonest predicate or an unsound legacy negation can supply incorrect success evidence. [Legacy reproduction](repros/legacy-false-branch.ts).
- `Object.assign(ordinaryCallback, typedCallable)` can synthesize apparent evidence through TypeScript's intersection return type. The library then sees a typed callable, while JavaScript executes the ordinary target. The reproduction prints two strings statically typed as numbers, and the Guard-based half already works on v1.17.2. This is callable replacement through a general TypeScript assignment primitive. Ordinary callback inference at the reviewed APIs did not perform this conversion. [Callable-intersection reproduction](repros/callable-intersection.ts).
- Explicit assertions, `any`, deliberately dishonest predicates, and disabling strict function variance sit outside these guarantees. For example, with `strictFunctionTypes: false`, the existing uncurried boolean fallback accepts a number-only callback for a string input. Under strict function variance the same call is rejected.

## 5. Binary composition matrix

| First stage         | Second stage        | Verified result and observations                                                                                                                                                                            |
| ------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Guard or Refinement | Guard or Refinement | Legacy predicate and narrowing, including first-stage domain, explicit generics, compatible contextual callbacks, and direct or curried parsing. A narrower unsupported callback domain is rejected.        |
| Guard or Refinement | Check               | Check retains the first domain and the second success evidence. A wider second stage keeps the relevant intersection. Both parsers expose the evidence; direct calls leave both branches intact.            |
| Check               | Guard or Refinement | Check retains first domain and intersected evidence. The stage must accept all values established by the first check. A disjoint honest broad Guard gives a Check with `never` evidence. Both parsers work. |
| Check               | Check               | Same domain and intersection rules. Both parsers work, including nested composition and wider callbacks. Conditional unions of separately inferred Check values have the limitations in P1-1.               |

Every row passed the packed runtime's binary and nested probes, with direct calls and both parsers. The type fixture checks deep nesting, both stage directions, incompatible domains, and positive output markers. Binary compositions with a Check maintained their boolean-only call signature.

## 6. Other API boundaries

| APIs                                                                                                  | Observed behavior                                                                                                                                                                                                                                                |
| ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `andAll`, `or`, `not`, `oneOf`                                                                        | Reject Check in guard/refinement positions. `not` requires the existing complement contract.                                                                                                                                                                     |
| `toStandardSchema`, `assert`, `guardIn`, `lazy`, `safeJsonParse`                                      | Reject Check at the public overloads. A boolean implementation parameter does not expose a public overload.                                                                                                                                                      |
| `struct`, `typedStruct`, `optionalKey`, collection combinators                                        | Reject Check in schema predicate positions and array, tuple, record, map, and set predicate positions.                                                                                                                                                           |
| `optional`, `required`, `nullable`, `nonNull`, `nullish`                                              | Reject Check. These wrappers require a Guard or Refinement.                                                                                                                                                                                                      |
| `refineKey`, `refineDefinedKey`, `refineIndex`, `equalsBy`                                            | Require Refinement or Guard in the validation position. `equalsBy` may use a compatible Check as a **selector**, where its output is a boolean projection.                                                                                                       |
| `everyArrayValue` and the corresponding iteration helpers, `toBooleanPredicates`, JavaScript `filter` | Boolean use is legitimate. Iteration tests truth, the adapter erases the marker, and filter retains the original element type.                                                                                                                                   |
| `predicateToRefine`, `define<T>`                                                                      | Their existing boolean adapter signatures can accept a domain-compatible Check. `predicateToRefine` makes the input-domain predicate claim. `define<T>` trusts the caller's claimed `T`. This intentionally enters the existing caller-owned predicate contract. |

## 7. Runtime contract

The emitted `and`, `safeParse`, `safeParseWith`, and Standard Schema JavaScript matches the published baseline. The ESM/CJS diff shows only the identity factory, its documentation, and its export. The marker has no runtime binding, export, or per-function property. Factory tests use frozen callbacks and compare all own property descriptors.

The packed ESM and CJS harness checks left-to-right, exactly-once calls at every reached stage, early exit at every position, and fresh evaluation after failures. It checks zero calls at construction, original identity at each stage and in the result, frozen nested inputs, and exact result own keys for pass and fail. Exceptions at each stage preserve identity for an Error, an object, a string, and `undefined`. Standard Schema is checked through its published `~standard` contract. [Runtime fixture](runtime.mjs).

## 8. Package and platform verification

| Check                                                       | v1.17.2                                                                | Candidate                                                                                                                           |
| ----------------------------------------------------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Library build, Oxlint and type suite                        | Pass                                                                   | Pass                                                                                                                                |
| Full Jest suite                                             | 442 tests passed                                                       | 449 tests passed                                                                                                                    |
| Whole-repository formatting                                 | Failed on 29 files                                                     | Failed on the same 29 files. Review files pass scoped formatting.                                                                   |
| Published declarations                                      | Pass on all eight compilers and both optional-property settings        | Pass on all 16 combinations with the new regression fixture. Independent diagnostic reproductions remain outside the passing suite. |
| Packed npm smoke                                            | ESM, CJS, NodeNext ESM/CJS type smoke pass on Node 22.23.4 and 24.22.1 | Same                                                                                                                                |
| Independent packed runtime                                  | Pass on Node 22.12.0, 22.23.4, 24.22.1 and 26.15.0                     | Same with all Check combinations                                                                                                    |
| Deno 2.9.8                                                  | Local JSR smoke and packed npm ESM/CJS runtime pass                    | Same                                                                                                                                |
| JSR packaging                                               | `npx jsr publish --dry-run --allow-slow-types` passes                  | Pass. No package published.                                                                                                         |
| vlt package-manager smoke                                   | ESM and CJS pass                                                       | Pass                                                                                                                                |
| Docs lint, production build and existing type example check | Pass                                                                   | Pass. The two Check reference snippets also type-check against the candidate pack and execute.                                      |

Compiler versions were TypeScript **5.4.5, 5.5.4, 5.6.3, 5.7.3, 5.8.3, 5.9.3, 6.0.3, and 7.0.2**. Node versions 22.23.4 and 24.22.1 are the repository's CI matrix. Node 22.12.0 and 26.15.0 were additional runtime checks. Node below 22 and TypeScript below 5.4 are outside the documented support matrix. Linux x86-64 was verified; other OS/architecture combinations were outside this run.

Initial sandboxed runs prevented the CLI test from spawning Node and Next.js from binding its local Turbopack worker. The pinned reruns completed with both full Jest suites and both production docs builds passing. JSR verification ran on the local candidate package; there is no published v1.18.0 artifact to smoke-test.

## 9. Bundle size and performance

Rolldown 1.2.8 with identical ESM, neutral platform, ES2022 target, minification, no comments, and gzip level 9. Byte counts measure each bundled fixture before and after gzip.

| Fixture                    | v1.17.2 min / gzip | Candidate min / gzip |
| -------------------------- | -----------------: | -------------------: |
| `isNumberPrimitive`        |        1,073 / 523 |          1,073 / 523 |
| Guard-only `and`           |        1,140 / 558 |          1,140 / 558 |
| Guard-only `safeParse`     |        1,210 / 592 |          1,210 / 592 |
| Guard-only `safeParseWith` |        1,232 / 595 |          1,232 / 595 |
| `constraint` alone         |                  — |          1,071 / 522 |
| Check `and`                |                  — |          1,150 / 558 |
| Check `safeParse`          |                  — |          1,220 / 592 |
| Check `safeParseWith`      |                  — |          1,242 / 593 |
| All runtime exports        |      9,774 / 3,502 |        9,815 / 3,522 |

All exports add 41 minified bytes and 20 gzip bytes. Unminified ESM grows by 242 bytes and CJS by 263 bytes. The opt-in fixtures use the same condition as the Guard fixtures. Their gzip deltas against the corresponding Guard fixtures are 0, 0, and -2 bytes. The published `.d.ts` and `.d.mts` each grow by 1,393 bytes. Existing bundles retain the same measured sizes when they leave the new export unused.

Runtime timings use Node 22.23.4 and mixed accepted/rejected inputs. Each workload uses three isolated processes per variant with order rotated, 500,000 warmup iterations per process, and seven 2-million-iteration samples per process. The table shows median [min–max] ns per operation across 21 samples. The standalone Check row compares invoking the factory's returned callback with invoking the original boolean function.

| Workload                              |    v1.17.2 Guard |  Candidate Guard |  Candidate Check |
| ------------------------------------- | ---------------: | ---------------: | ---------------: |
| Primitive                             | 0.63 [0.57–1.03] | 0.65 [0.58–1.19] | 0.60 [0.58–0.68] |
| Binary `and`                          | 0.93 [0.90–1.01] | 0.93 [0.89–1.50] | 0.93 [0.89–0.97] |
| `safeParse`                           | 5.25 [5.20–5.32] | 5.44 [5.25–6.50] | 5.25 [5.21–5.40] |
| `safeParseWith`                       | 5.44 [5.26–6.89] | 5.25 [5.16–6.01] | 5.34 [5.20–6.05] |
| Original callback or standalone Check | 2.67 [2.59–2.82] | 2.65 [2.60–2.84] | 2.69 [2.59–2.79] |

The ranges overlap and the small changes point in both directions. The functions being timed have unchanged JavaScript bodies, and these microbenchmarks provide no reproducible evidence of a Guard-path runtime regression. The script measures steady-state calls with result validity consumed, rather than parser construction speed or application throughput. [Measurement fixture](measure.mjs).

## 10. Documentation and migration

The predicate and parse reference pages explain both-branch behavior, direct constraints, successful `result.value`, `safeParseWith` input domains, and dependence on legacy success claims. Their Check examples compile and run. The public JSDoc covers the new factory, successful type, and identity contract. The logic page, README quick start and composition guide, and agent guidance still teach arbitrary value tests via `predicateToRefine` without a nearby account of the false branch or a path to Check.

A short `constraint` plus `safeParse` example in the README and decision-table updates for the logic and agent guidance would give users an incremental migration path. Keep existing two-sided examples for true type membership and keep `predicateToRefine` available for existing integrations. One support list can link to the predicate and parse references and name the current Check-aware library APIs. [Predicate reference](<../../docs/app/(en)/api-reference/predicate/page.tsx#L67>), [Parse reference](<../../docs/app/(en)/api-reference/parse/page.tsx#L60>), [Logic reference](<../../docs/app/(en)/api-reference/logic/page.tsx#L10>).

## 11. Findings and follow-ups

Each intentional diagnostic reproduction is separate from the passing CI fixture.

### P0-1 · Legacy full-function adapters fail to assign

- **Reproduction and result.** Assign a Guard/Refinement-only forwarding adapter to a port derived from `Pick<typeof import('is-kit'), 'and' | 'safeParseWith'>`. The same adapter should still compile. The candidate reports TS2322 because the port now requires Check overloads. The `safeParse` adapter in the same fixture still assigns. [Reproduction](repros/legacy-adapters.ts), [and overloads](../../src/core/logic.ts#L35), [safeParseWith overloads](../../src/core/parse.ts#L38).
- **Scope.** All eight compilers and both optional-property settings. The complete fixture passes against published v1.17.2.
- **Resolution.** **Blocks v1.18.0 as scoped.** Preserve full-type substitution through a compatibility-reviewed API design, or schedule the expanded callable contracts as a breaking change. Existing wrappers can forward the candidate functions directly or pin a local Guard-only port type. Overload order alone cannot make a Guard-only substitute implement a Check overload.

### P1-1 · Inferred Check unions lose evidence or fail to compose

- **Reproduction and result.** Choose between two Checks that accept `unknown` and establish `number` or `string`. The conditional value is assignable to `Check<unknown, number | string>`, so the inferred calls should preserve that evidence. Uncurried parse returns `ParseResult<unknown>`. Curried parse and first-stage composition reject the inferred union. Second-stage composition widens to `Check<unknown, unknown>`. A mixed Guard/Check first-stage union can also be rejected. [Reproduction](repros/union-evidence.ts), [safeParse](../../src/core/parse.ts#L10), [safeParseWith](../../src/core/parse.ts#L38), [and](../../src/core/logic.ts#L35).
- **Scope.** All eight compilers and both settings. Check is absent in v1.17.2.
- **Resolution.** Follow up with same-domain union inference and negative cases for incompatible domains. **Non-blocking by itself.** The widening is conservative, and an explicitly typed Check with union evidence works.

### P1-2 · A decorated Check can fail declaration emit

- **Reproduction and result.** Export the result of a generic helper that attaches a string label to the original Check. Expected an inferred Check intersection declaration. Actual TS4023 for the private marker. Direct Check and parser exports emit. [Reproduction](repros/declaration-emit.ts), [marker](../../src/types/core.ts#L1).
- **Scope.** All eight compilers with declaration emit and both settings. v1.17.2 has no Check marker.
- **Resolution.** Document an explicit `Check<A, B> & { label: string }` annotation for declaration authors. Review marker representation with a focused declaration compatibility change. **Non-blocking by itself.** The explicit public annotation works.

### P1-3 · Primary authoring recipes omit the Check migration path

- **Reproduction and result.** Follow the positive-number or nonempty-string recipe and use the resulting guard in a false branch. Users should find the Check path and understand the legacy complement assumption. The recipes still prominently recommend a legacy value constraint and omit Check. A rejected value can still inhabit the successful type. [Legacy reproduction](repros/legacy-false-branch.ts), [README quick start](../../README.md#L144), [README composition usage](../../README.md#L352), [Agent rules](../../docs/agent-rules.md#L28), [Agent selection table](../../plugins/is-kit/skills/use-is-kit/references/guard-selection.md#L7).
- **Scope.** All consumers. The legacy recipes predate Check. The need for a migration path arises in the candidate.
- **Resolution.** Add a short migration example and decision-table row, link the limited support list, and label the legacy caller-owned contract. **Non-blocking by itself.**

### P2-1 · Whole-repository formatting already fails

- **Reproduction and result.** Run `pnpm format:check` on either clean worktree. Expected a clean formatting check. Oxfmt 0.71.0 reports the same 29 files on both baselines. [Example flagged file](<../../docs/app/(en)/api-reference/logic/page.tsx>).
- **Scope.** Pinned local toolchain. Present in v1.17.2.
- **Resolution.** Handle in a separate formatting cleanup. **Non-blocking.**

### P3-1 · An overloaded second predicate can lose literal precision

- **Reproduction and result.** Compose a numeric Check with a predicate overloaded for `number → 1` and `unknown → 1 | 'other'`. The number-specific overload would establish `1`. The actual result is `Check<unknown, number>`. A local `Refinement<number, 1>` annotation retains `1`. [Reproduction](repros/overloaded-refinement.ts), [second-stage overloads](../../src/core/logic.ts#L41).
- **Scope.** All eight compilers and both settings. The Check path is new. The analogous Guard-only call also loses precision on both packs under TypeScript 6.0.3.
- **Resolution.** Document the local annotation if this pattern recurs. Keep overload changes behind compatibility tests. **Non-blocking.**

## 12. Decision and reproduction

**NOT READY — BLOCKING ISSUES FOUND.** Resolve the compatibility decision in P0-1 before proceeding with v1.18.0 as a minor release. The diagnostic fixtures retain the original behavior for review and the integration fixture runs in the existing packed TypeScript matrix.

Run from the review checkout with Node 22.23.4 and pnpm 11.2.2:

```sh
pnpm build
pnpm lint
pnpm test --runInBand
pnpm test:types
for ts in 5.4 5.5 5.6 5.7 5.8 5.9 6.0 7.0; do
  pnpm test:typescript-compat "$ts"
done
pnpm test:package
pnpm test:package:vlt
pnpm --filter ./docs lint
pnpm --filter ./docs build
pnpm --filter ./docs test:examples
```

For isolated consumer reproductions, unpack the npm release and the candidate `npm pack` into separate `node_modules/is-kit` directories, or install each tarball with `npm install --ignore-scripts <tarball>` in an empty consumer. Copy `legacy.ts`, `runtime.mjs`, and the reproductions into the consumer's root so resolution uses the artifact under test. Run `node runtime.mjs` for v1.17.2 and `node runtime.mjs --check` for the candidate. Under Deno use `deno run --no-lock --node-modules-dir=manual -A runtime.mjs` with the same argument. The local JSR package is checked with the commands in [the Deno workflow](../../.github/workflows/deno-smoke.yaml).

Use any one of the pinned TypeScript binaries with the following options and repeat with `--exactOptionalPropertyTypes false`.

```sh
tsc --strict --noUncheckedIndexedAccess --exactOptionalPropertyTypes true \
  --module NodeNext --target ES2022 --noEmit legacy-adapters.ts
tsc --strict --noUncheckedIndexedAccess --exactOptionalPropertyTypes true \
  --module NodeNext --target ES2022 --noEmit union-evidence.ts
tsc --strict --noUncheckedIndexedAccess --exactOptionalPropertyTypes true \
  --module NodeNext --target ES2022 --declaration --emitDeclarationOnly \
  declaration-emit.ts
```

Measure both unpacked consumers with the repo's locked Rolldown build. In this checkout its entry was `node_modules/.pnpm/rolldown@1.2.8/node_modules/rolldown/dist/index.mjs`.

```sh
node research/check-integration/measure.mjs \
  /path/to/baseline-consumer /path/to/candidate-consumer \
  node_modules/.pnpm/rolldown@1.2.8/node_modules/rolldown/dist/index.mjs
```
