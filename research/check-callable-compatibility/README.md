# Check callable compatibility probes

These are isolated package-consumer probes for [is-kit #562](https://github.com/necoz-oss/is-kit/issues/562). The candidate is `bf6ed64c5c155deec115e6708309cf537c916013`. The unmodified packs have SHA-1 hashes `c2065ee1064431aab40413639ff3db9a9778a02e` for the published package and `b7e879b18a6afa1370ccf35dd1d7c072f3be406e` for the candidate. The candidate manifest still says `1.17.2`.

Run with Node 22.23.4. Use `pnpm build` and `npm pack` from the pinned candidate checkout, and `npm pack is-kit@1.17.2` from a different directory. The investigation branch has the same source, so building there produces the same candidate pack. Put the two tarballs in distinct directories so the second pack cannot overwrite the first.

The runner reads original fixtures directly from the pinned [#561 review commit](https://github.com/necoz-oss/is-kit/tree/378a05b3d519f7589a7a441a373675b8dfa45245/research/check-integration). If that object is missing from the clone, fetch it with `git fetch origin 378a05b3d519f7589a7a441a373675b8dfa45245`. Install the compiler aliases in an empty scratch project and pass its `node_modules` to the runner.

```sh
npm install --no-save ts54@npm:typescript@5.4.5 ts55@npm:typescript@5.5.4 \
  ts56@npm:typescript@5.6.3 ts57@npm:typescript@5.7.3 \
  ts58@npm:typescript@5.8.3 ts59@npm:typescript@5.9.3 \
  ts60@npm:typescript@6.0.3 ts70@npm:typescript@7.0.2
```

From the investigation checkout, run these with absolute paths for the artifacts.

```sh
node research/check-callable-compatibility/run.mjs \
  /path/to/published.tgz /path/to/candidate.tgz /path/to/compiler/node_modules
node research/check-callable-compatibility/bundles.mjs \
  /tmp/is-kit-562-matrix-XXXXXX \
  node_modules/.pnpm/rolldown@1.2.8/node_modules/rolldown/dist/index.mjs
```

The first command prints the scratch path and runs 112 projects with strict NodeNext resolution. Each project compiles a set of positive examples and expected errors. The runner changes the name of the alias for the cross-version copy only, so TypeScript sees two package identities despite the matching version strings. Both primary artifact copies preserve their original package identities. All five additive or deferred prototypes compare the legacy declarations directly against the published pack, and reuse the candidate JavaScript. Runtime checks exercise both ESM and CJS. The bundle command measures minified ESM bytes and gzip level 9 bytes.
