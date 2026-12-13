# is-kit v1.18.0 final release-readiness review

## Verdict

**READY WITH EXPLICIT RISK ACCEPTANCE.** The packed candidate passed the supported compiler and package matrix. Ordinary Guard and Refinement calls, actual function forwarding, and legacy runtime behavior passed the comparative probes. Check and declaration emit passed for the supported construction patterns. The candidate still has two known #562 callable substitution limitations. This review also reproduced a Check-specific way to transfer phantom evidence through object spread and `Object.assign`. It affects code that replaces the validating callable while attaching metadata inferred from a different Check. No blocker was found in the supported use reviewed. Release and version approval remain with the maintainer. [Maintainer decision](https://github.com/necoz-oss/is-kit/issues/562#issuecomment-7674238400)

## Baseline and change inventory

| Input                             | Commit                                                                           | Artifact                                                                                                                  |
| --------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Published npm `is-kit@1.17.2`     | `cb82e966b7aa86d91fc5558f1fe0f2c3ff297590`, registry `gitHead` and Git tag agree | SHA-1 `c2065ee1064431aab40413639ff3db9a9778a02e`                                                                          |
| Fetched `origin/main` for v1.18.0 | `8a42c9deda6a5297d7b3075db8d699d29d255d3a`                                       | Built and npm-packed locally. SHA-1 `f7f35e84176b7178fd9ffb73309eb2b5f91004ca`. npm and JSR manifests still say `1.17.2`. |

GitHub confirmed #568, #570, and #571 merged and their merge commits are on the candidate. The complete comparison includes 17 commits, eight merges and 54 changed files. [Full pinned diff](https://github.com/necoz-oss/is-kit/compare/cb82e966b7aa86d91fc5558f1fe0f2c3ff297590...8a42c9deda6a5297d7b3075db8d699d29d255d3a) · [npm registry metadata](https://registry.npmjs.org/is-kit/1.17.2)

| Change | Scope                                                                                                                           |
| ------ | ------------------------------------------------------------------------------------------------------------------------------- |
| #552   | Added Check and `constraint`, Check-aware `and` and `safeParse`, and the corresponding tests and initial guidance.              |
| #559   | Added Check-aware `safeParseWith` overloads, docs, and tests.                                                                   |
| #568   | Added shared-input and successful-evidence inference for conditional validator unions, including mixed and nested compositions. |
| #570   | Changed the declaration representation of Check to a named callable object and added packed downstream declaration round-trips. |
| #571   | Clarified the two-sided predicate contract, Check migration and limits, agent instructions, and public JSDoc.                   |
| #553   | Extracted a shared API-reference page layout and migrated API-reference pages.                                                  |
| #558   | Improved object Guard API-reference readability.                                                                                |
| #556   | Added the v1.17.2 changelog entry.                                                                                              |

## API and callable compatibility

- **Export compatibility passed.** The ESM/CJS runtime names went from 86 to 87 with `constraint`. Both declarations went from 107 to 109 named exports with `Check` and `constraint`. All previous exports were present. The packaged manifests are identical. The export map still has one root entry with `types` pointing to `index.d.ts`, ESM to `index.mjs`, and CJS to `index.js`.
- **Ordinary source compatibility passed in the tested scenarios.** Direct Guard/Refinement calls, explicit one- and two-argument parser generics, two- and three-argument `and` generics, contextual callbacks, legacy narrowing, and the historical broad-boolean `safeParse` fallback passed. Re-exports, generic identity forwarding, object and DI forwarding of the actual functions, and assignment to a pinned legacy port passed. The previous last signatures remain in place and the tested `Parameters` and `ReturnType` results match. Contextual inferred-predicate calls were independently compared on TS 5.5, 6.0 and 7.0.
- **Independent substitution has known breaking cases.** The original Guard-only replacements and old-package function types compiled on the baseline and failed for `and` and `safeParseWith` on all 16 compiler/optional-property combinations. A hand-written forwarding wrapper carries its own declared signatures. The actual exports carry the expanded signatures. The documented `safeParse` substitution still compiled and its runtime witness returned a string typed as a number on all 16 combinations. The actual `safeParse` returned the accepted original value in the runtime checks. The rerun found no additional substitution failure. Downstream prevalence is unknown. [Original adapters](https://github.com/necoz-oss/is-kit/blob/378a05b3d519f7589a7a441a373675b8dfa45245/research/check-integration/repros/legacy-adapters.ts) · [Cross-package assignment](https://github.com/necoz-oss/is-kit/blob/5aeb044b1d650043ac7baf56ba62d20d222c7114/research/check-callable-compatibility/cross-assignment.ts) · [Runtime witness](https://github.com/necoz-oss/is-kit/blob/5aeb044b1d650043ac7baf56ba62d20d222c7114/research/check-callable-compatibility/safe-parse-witness.ts)
- **Strict SemVer compatibility fails for those public callable assignments.** #562 explicitly prioritizes normal use and covers the observed substitution cases as a design decision. Discouraging substitutes is migration guidance. The compiler-accepted gap remains open. [Maintainer decision](https://github.com/necoz-oss/is-kit/issues/562#issuecomment-7674238400) · [SemVer 2.0.0](https://semver.org/#spec-item-8)

## Successful evidence and declaration emit

`constraint` returns the exact callback, including frozen functions, and never invokes it during construction. There is no runtime evidence marker. A Check's own call returns boolean and leaves both control-flow branches unchanged. Parsers expose evidence on success, preserve the original input, and leave the input type intact on failure. The private evidence field is readonly and covariant. The call input is contravariant under strict function checking. A plain boolean or a Guard cannot be assigned directly as a Check. Explicit generic arguments could not invent evidence or widen tested invalid domains.

The candidate's overloads cover single validators and conditional unions. Union-aware signatures infer the input accepted by every alternative and constrain successful evidence to that input. Mixed Guard/Check compositions stay Checks. Composing with disjoint successful evidence produced `never` in the tested cases. The additional packed probes exercised a conditional union on both stages, an already-impossible first stage, a second Check with a wider evidence domain, a Guard/Check union over a discriminated input, and type evidence erasure. Incompatible domains and unsafe explicit generics remained rejected. [Overloads](https://github.com/necoz-oss/is-kit/blob/8a42c9deda6a5297d7b3075db8d699d29d255d3a/src/core/logic.ts#L36-L73) · [Union inference](https://github.com/necoz-oss/is-kit/blob/8a42c9deda6a5297d7b3075db8d699d29d255d3a/src/core/check-internals.ts) · [Packed union suite](https://github.com/necoz-oss/is-kit/blob/8a42c9deda6a5297d7b3075db8d699d29d255d3a/tests/typescript-compatibility/check-unions.ts)

**New Check-specific metadata case.** Spread drops a Check's call signature but preserves its phantom property in TypeScript's object type. `Object.assign` can attach that inferred property type to an unrelated boolean callable. This compiled and produced an invalid success type on all 16 combinations, without casts or a false Guard annotation.

```ts
import { and, constraint, isNumberPrimitive, safeParse } from 'is-kit';
import type { ParseResult } from 'is-kit';

const positive = and(
  isNumberPrimitive,
  constraint((n: number) => n > 0)
);
const ordinary = (_: unknown): boolean => true;
const contaminated = Object.assign(ordinary, { ...positive });
const result: ParseResult<number> = safeParse(contaminated, 'wrong');
// { valid: true, value: 'wrong' }
```

The actual parser returns the input and the actual callback returns true. The output promise is fabricated by attaching evidence from an unrelated callback. This is a new manifestation of TypeScript's structural typing boundary for callable/metadata merging. Plain functions create no marker on their own. The old Guard intersection witness already had the same practical failure when `Object.assign` inferred a copied predicate's call signature. The Check spread variant keeps only the phantom property in the source type. The supported pattern decorates the validator itself, such as `Object.assign(check, { label })`, or forwards its behavior exactly. A focused docs and regression-fixture follow-up would make this distinction explicit. [Earlier Guard/Check intersection witness](https://github.com/necoz-oss/is-kit/blob/378a05b3d519f7589a7a441a373675b8dfa45245/research/check-integration/repros/callable-intersection.ts)

**Declaration emit passed.** Three variants ran per compiler and flag pair. Public ESM and CJS consumers resolve the packed `index.d.ts` through the public export map. A separate fixture also round-trips the packed `index.d.mts`. Producer and independent downstream projects passed with direct, inferred, identity-wrapped, generically decorated and nested decorated Checks, metadata intersections, Check unions, mixed compositions, and reusable parser factories. The emitted downstream API referred to the public `Check` type. The unique symbol declaration is private in both package declaration files and is absent from both JS bundles. The documented annotated export workaround passed in ESM and CJS with TypeScript 5.5 through 7.0 under both optional-property settings. TS 5.4 predates `isolatedDeclarations`. [Producer](https://github.com/necoz-oss/is-kit/blob/8a42c9deda6a5297d7b3075db8d699d29d255d3a/tests/typescript-compatibility/declaration-producer.ts) · [Downstream](https://github.com/necoz-oss/is-kit/blob/8a42c9deda6a5297d7b3075db8d699d29d255d3a/tests/typescript-compatibility/declaration-downstream.ts)

## Runtime and package matrix

The published and candidate ESM and CJS bodies differ only in the identity factory, its export and predicate comments. The packed runs on both Node versions verified left-to-right callback evaluation, short-circuiting, exception identity, boolean coercion for JavaScript callers, strict input identity, object and collection validation, recursive lazy initialization, discriminant selection, Standard Schema results, and numeric semantics including signed zero, NaN and infinities. There are no new production dependencies or per-input brand checks. The unchanged legacy parser, combinator, and schema adapter bodies also passed all 449 repository tests.

| Check                                                     | Result                                                                                                                                                                                                                                                                 |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TS 5.4.5, 5.5.4, 5.6.3, 5.7.3, 5.8.3, 5.9.3, 6.0.3, 7.0.2 | All 16 compiler/flag cells passed. This includes packed consumer type tests and ESM/CJS producer and downstream round-trips.                                                                                                                                           |
| Node 22.23.4 and 24.22.1                                  | Both npm tarball smoke jobs passed, including ESM/CJS runtime and declaration resolution. Comparative packed runtime probes passed on both versions. Package engines remain `>=22`.                                                                                    |
| vlt 1.x                                                   | Repository smoke test passed for candidate ESM and CJS.                                                                                                                                                                                                                |
| Deno 2.9.8                                                | Repository local JSR smoke and an additional type-checked Check/union smoke passed.                                                                                                                                                                                    |
| JSR packaging                                             | `npx jsr publish --dry-run --allow-slow-types` passed. The existing allow-slow-types flag produces the expected JSR declaration performance warning.                                                                                                                   |
| Standard Schema                                           | Both packages passed with `@standard-schema/spec@1.1.0` under both flag settings, including generic consumer validation, original success identity and issues.                                                                                                         |
| Build, lint, Jest, tsd and property refinement type test  | Passed. The sandbox initially blocked Jest CLI subprocesses and registry operations. Reruns with authorized subprocess and registry access passed.                                                                                                                     |
| Formatting                                                | Repository-wide check found 27 files on the candidate and 29 on the tag. The candidate findings are a subset of the tag findings.                                                                                                                                      |
| npm contents                                              | Same 10 paths including both JS and declaration formats, CLI, README, license and agent rules. No export-map, entry, side-effects flag, bin, engines, npm/JSR manifest, lockfile or dependency change. Packed bytes 58,764 → 60,895. Unpacked bytes 236,541 → 244,802. |

## Bundles and runtime measurement

Node 22.23.4 on Linux x86_64 WSL2, AMD Ryzen 9 7900. Rolldown 1.2.8 resolved the installed packs via their package manifests. Outputs were neutral-platform ES2022 ESM, minified with comments removed, then gzip level 9 via Node zlib. Each fixture exported its result so the workload remained live.

| Equivalent fixture                      | v1.17.2 min / gzip | Candidate min / gzip |    Min delta |   Gzip delta |
| --------------------------------------- | -----------------: | -------------------: | -----------: | -----------: |
| Single number-primitive Guard           |        1,073 / 523 |          1,073 / 523 |       0 (0%) |       0 (0%) |
| Guard composition                       |        1,140 / 558 |          1,140 / 558 |       0 (0%) |       0 (0%) |
| Legacy parser                           |        1,210 / 592 |          1,210 / 592 |       0 (0%) |       0 (0%) |
| Legacy curried parser                   |        1,232 / 595 |          1,232 / 595 |       0 (0%) |       0 (0%) |
| Representative object/collection schema |      3,139 / 1,260 |        3,139 / 1,260 |       0 (0%) |       0 (0%) |
| Full public runtime exports             |      9,774 / 3,502 |        9,815 / 3,522 | +41 (+0.42%) | +20 (+0.57%) |

| Check-only fixture      | Candidate min / gzip |
| ----------------------- | -------------------: |
| Standalone constraint   |          1,071 / 522 |
| Check composition       |          1,150 / 558 |
| Check parser            |          1,220 / 592 |
| Check curried parser    |          1,242 / 593 |
| Check union composition |          1,235 / 597 |

The unused `constraint` binding disappeared from the named primitive import. A bare package import reduced to the empty control at 30 / 50 bytes. When a named Guard is used, unrelated initializers and property reads remain, including Map and Set brand guard factories, `Date.prototype.getTime`, and typed-array descriptor access. The primitive bundles are byte-identical across versions. The representative schema's unminified difference is JSDoc only. This reproduces the classes of residual retention reported in #569. [Purity issue](https://github.com/necoz-oss/is-kit/issues/569) · [Upstream bundle](https://github.com/open-circle/schema-benchmarks/blob/b8b2a335abcb5950ba869c54ad646b8e97f97228/schemas/libraries/is-kit/download_compiled/index/unminified.js#L114-L139)

Each row below gives median [min–max] ns/op. Each variant used three fresh processes in rotated order, with 500,000 warm-up calls and seven samples of 2 million mixed-input operations per process. The harness consumed and compared result counts. The raw/callback row compares a raw callback in both legacy columns with the identical callback passed through `constraint` in the last column.

| Workload              |    v1.17.2 legacy | Candidate legacy |   Candidate Check |
| --------------------- | ----------------: | ---------------: | ----------------: |
| Primitive             |  0.62 [0.58–0.72] | 0.61 [0.58–0.76] |  0.62 [0.57–0.67] |
| `and`                 |  0.93 [0.87–1.54] | 0.98 [0.86–1.67] |  0.89 [0.86–1.47] |
| `safeParse`           |  5.87 [5.09–8.34] | 5.52 [5.18–8.32] |  5.93 [5.10–9.45] |
| `safeParseWith`       | 5.67 [5.42–10.30] | 5.80 [5.25–8.69] | 5.97 [5.35–11.31] |
| Raw/identity callback |  2.76 [2.58–3.21] | 2.77 [2.63–4.80] |  2.81 [2.57–5.10] |

The ranges overlap. These tight V8 loops measure a JIT-optimized steady state with constant callback shapes and a small input set. They do not establish an application-level speed change. Bundles are fixture- and bundler-specific.

## Documentation and migration

README, API reference, Best Practices, the migration guidance, AGENTS.md, packaged agent rules, skill and references, and public JSDoc were reviewed. Guard and Refinement remain the defaults for accurate two-sided predicates. Check is opt-in. The guidance correctly leaves `predicateToRefine` available, explains its full contract, covers `and`, `safeParse` and `safeParseWith`, and directs users to apply value constraints separately from predicate-only combinators. Sound existing predicates need no migration. The predicate page documents both #562 limitations and the annotated declaration workaround. The site type check, docs lint and nullish example test passed. All 62 candidate import-bearing examples compiled against the pack under strict mode with both flag settings after providing context for two unchanged README excerpts. The TanStack example used `@tanstack/react-form@1.33.6`. The API-client example used minimal declarations for the application-specific types and functions it references. Both excerpts also compiled against the published baseline with the same context. Standard Schema itself passed independently against the published spec types. The old agent-rules example also had a top-level return, fixed in the candidate. [Predicate guidance](https://github.com/necoz-oss/is-kit/blob/8a42c9deda6a5297d7b3075db8d699d29d255d3a/docs/app/%28en%29/api-reference/predicate/page.tsx#L64-L143) · [Best Practices](https://github.com/necoz-oss/is-kit/blob/8a42c9deda6a5297d7b3075db8d699d29d255d3a/docs/app/%28en%29/guides/best-practices/page.tsx#L218-L281)

The guard-selection table still groups `isNumber` under general primitive/type guards. `isNumberPrimitive` accepts the full number primitive domain, including NaN and ±Infinity. `isNumber` accepts finite numbers. On both packages, TypeScript permits `value.toUpperCase()` after `!isNumber(value)` for a `string | number` input, and it throws when that input is Infinity. The table's later runtime note correctly distinguishes acceptance but leaves the false-branch risk implicit. The `or` API example still uses `or(isString, isNumber)` without saying its numeric IDs are limited to finite values. The declaration banner's broad `define<T>` recommendation also lacks the two-sided proviso now present in source JSDoc and the agent rules. [Guard-selection table](https://github.com/necoz-oss/is-kit/blob/8a42c9deda6a5297d7b3075db8d699d29d255d3a/plugins/is-kit/skills/use-is-kit/references/guard-selection.md#L7-L50) · [Logic example](https://github.com/necoz-oss/is-kit/blob/8a42c9deda6a5297d7b3075db8d699d29d255d3a/docs/app/%28en%29/api-reference/logic/page.tsx#L74-L92) · [Declaration banner](https://github.com/necoz-oss/is-kit/blob/8a42c9deda6a5297d7b3075db8d699d29d255d3a/tsdown.config.mts#L3-L11)

## Finding dispositions

| Classification   | Affected API and evidence                                                                                                                                                                                | Impact and next action                                                                                                                                                                         |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **KNOWN RISK**   | `and`, `safeParseWith`: Guard-only substitution/cross-assignment compiles in v1.17.2 and fails in the candidate. Known from #562.                                                                        | Public source break for independently typed mocks, DI and wrappers. Accept explicitly under the narrower compatibility policy. Forward actual exports or declare a local capability port.      |
| **KNOWN RISK**   | `safeParse`: old callable substitute returned wrong success value in all 16 current reproduction cells. Known from #562.                                                                                 | Existing candidate type-system gap remains. Disclose it and keep #562 open.                                                                                                                    |
| **KNOWN RISK**   | `Check` with metadata transfer: new spread-plus-assign witness above.                                                                                                                                    | Consumer code can launder evidence when attaching metadata to a different callback. Accept the unsupported pattern as a structural typing limit and document the callable-preserving boundary. |
| **FOLLOW-UP**    | `and` with an overloaded second refinement: #561 fixture infers `Check<unknown, number>` where the intended numeric signature implies `Check<unknown, 1>`. Reproduced on 5.4, 6.0 and 7.0.               | Inference is conservative. Explicitly select a `Refinement<number, 1>` signature, which the same fixture verifies. Extend the existing overloaded-callback guidance to `and`.                  |
| **FOLLOW-UP**    | Selection table, numeric `or` example and emitted `define` banner still give incomplete guidance. The underlying wordings already existed on the tag.                                                    | Split the table into full number-domain versus finite validation, state the false-branch consequence next to the table and example, and align the emitted banner with the two-sided contract.  |
| **PRE-EXISTING** | `isNumber` and other numeric subset Guards use numeric predicate types with narrower runtime acceptance. The Infinity reproduction fails on both packages.                                               | Use `isNumberPrimitive` for type discrimination and opt-in Checks for arbitrary value constraints. Track the broader legacy contract in #527.                                                  |
| **PRE-EXISTING** | #569 retained factory calls and built-in reads, repository formatting findings and abbreviated README excerpts.                                                                                          | Keep the purity optimization in #569. The formatter diagnostics are shared with the tag. The two abbreviated excerpts compiled after setup.                                                    |
| **PRE-EXISTING** | JSR source packaging uses `--allow-slow-types`.                                                                                                                                                          | The existing dry-run flow passed. Keep the published JSR smoke for the release pipeline.                                                                                                       |
| **UNVERIFIED**   | Downstream substitution prevalence, other bundlers and workloads, a live JSR install of the unpublished candidate, and behavior in a real application supplying the README API-client excerpt’s context. | No downstream usage estimate. Published-registry validation remains for the release pipeline.                                                                                                  |

No **BLOCKER** was found under the accepted Guard-first direction. The newly observed metadata case warrants a focused follow-up titled **Document Check evidence when decorating or replacing callables**. The numeric table and declaration banner warrant **Distinguish number type guards from finite-number validation in agent guidance**.

## Release version, channel and disclosures

Strict SemVer points to a major release, such as a `2.0.0-rc.1` prerelease on `next` before stable. If the maintainer elects v1.18.0 under the #562 compatibility direction, record the minor-release exception explicitly and use a v1.18.0 prerelease on `next` before promoting to `latest`. The prescriptive compatibility claim should be limited to the supported ordinary call and forwarding patterns verified here. [SemVer 2.0.0](https://semver.org/#spec-item-8)

Suggested release-note disclosures:

- `constraint` and `Check` add opt-in one-sided evidence through `and`, `safeParse` and `safeParseWith`. Successful validation returns the original input. Sound Guards and Refinements remain the default.
- Expanded callable types can reject independently implemented Guard-only `and` and `safeParseWith` substitutes. TypeScript can accept a `safeParse` substitute that violates the new success contract. Forward the actual exports or own a narrower adapter interface.
- Preserve the validator when adding metadata. Copying inferred Check metadata onto an unrelated callable can carry evidence it does not establish. For `isolatedDeclarations`, explicitly annotate decorated exports.
- Use `isNumberPrimitive` for the whole number type. A failed finite-number validation can still leave a number.

No release version, tag, publication or production change was made during the review. See [reproduction commands](README.md) for all artifact and compiler setup.
