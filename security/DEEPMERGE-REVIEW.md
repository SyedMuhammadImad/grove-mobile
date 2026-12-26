> Historical Grove 0.9 mitigation. Superseded in 0.9.1: the deepmerge runtime is removed and Expo resolves the independent @grove/config-merge adapter. See ../../docs/RELEASE-0.9.1.md and ../vendor/config-merge/README.md. The old advisory remains relevant to the isolated regression fixture only.

# deepmerge local mitigation — 2026-10-30

The fresh npm audit reports seven low-severity dependency entries, all rooted in deepmerge 4.3.1. [GHSA-gcqx-w48m-w2h4](https://github.com/advisories/GHSA-gcqx-w48m-w2h4) lists no upstream patched version. No high or critical entries were returned. Do not downgrade Expo to npm's suggested obsolete major version to conceal this graph.

The exploit is copying an own `__proto__` property into a fresh ordinary object through assignment, which invokes the inherited prototype setter. Grove changes all three destination writes in the CJS and UMD distributions to `Object.defineProperty` with an enumerable, writable, configurable data descriptor. Keys remain data, normal merges and symbols retain their semantics, and the result's prototype is not replaced. Original MIT licensing is retained in the installed package. This is a local mitigation, not a renamed package or a claim that upstream published a fix.

`patches.json` records exact pristine/patched SHA-256 values and complete patched bytes. Installation accepts only the reviewed upstream version and file hashes; unexpected versions/layouts fail closed before applying any patch. Lifecycle scripts must remain enabled. The shared security checker verifies the only installed copy and applies both distributions. Regression tests reproduce the original target-copy exploit, cover hostile source/null-prototype/nested cases, normal Expo configuration merges, custom arrays, symbols, actual Expo consumer resolution and the UMD bundle.

`npm audit` remains seven low entries because registry scanning cannot see local code repairs. Keep that raw result visible. The bounded exploit is mitigated by passing regressions; this does not establish absence of every possible vulnerability or substitute for future upstream updates.
