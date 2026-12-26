# Grove 0.8.3 dependency replacement - 27 October 2026

The app dependency tree now removes node-forge completely. The replacement uses Node native crypto/OpenSSL for RSA key generation, signing and verification, and @peculiar/x509 2.2.0 with native WebCrypto for X.509 certificate/CSR handling. No Forge implementation is renamed or bundled. npm audit uses its normal unfiltered advisory check; no forced SDK downgrade or audit suppression is used.

Two explicit local forks preserve Expo package names for resolution: @expo/cli 57.0.32+grove.1 and @expo/code-signing-certificates 0.0.6+grove.1. These are project-maintained ports, not official Expo releases. The CLI awaits asynchronous CSR generation and reads iOS signing identities through the new certificate adapter. Its optional expo-router peer is constrained to the SDK 57 range; no router is installed. The remaining CLI runtime source is byte-identical to the integrity-checked upstream tarball. Original MIT licenses, exact changed-file diff, upstream and fork hashes, and certificate-port source are in vendor/.

The maintained X.509 library handles certificate/CSR encoding; the replacement contains no RSA arithmetic or custom signature-verification algorithm. The public-key WebCrypto import is exportable so its public bytes can be embedded in certificates; imported private signing keys remain non-exportable. Existing PEM key formats, old Forge-generated public certificates, manifest signatures, certificate usage/validity checks, Unicode names, project-scoping extension and iOS identity fields are covered by tests. Three generator functions now return Promises; the actual CLI CSR caller is updated. This is not a general-purpose Forge API shim.

21 dependency tests cover the real Expo consumers, 18 low-exponent malformed DigestInfo cases, two malformed certificates, CSR issuance/tampering, missing/wrong extensions, mismatched keys, validity windows, existing-certificate compatibility, and the retained braces/Xcode/Zod guards. Fixtures use disposable keys. The retained legacy public certificate has no private key. Temporary test signing material is removed after tests. Successful fixtures are bounded compatibility evidence, not independent cryptographic certification.

Install with npm ci and lifecycle scripts enabled. postinstall checks the exact fork files/tarball hashes and rejects any resolvable or locked Forge copy before applying the five retained braces hardening files. The EAS post-install hook runs the full suite. See evidence/0.8.3 for clean install, raw audit, tests, exports and build evidence; artifact and physical-device qualification remain separate. EAS's separately installed CLI/host tools are outside this app lockfile and are not claimed Forge-free.

Maintenance cost: rebase these ports and rerun all compatibility/build checks on Expo upgrades, or remove them when an official Forge-free Expo path is available. Rebuild the local tarballs with scripts/rebuild-native-crypto.py --work-dir <disposable-directory>; that script verifies official upstream tarball integrity before packing. iPhone enrollment/native signing and physical-device testing remain pending.

## Historical reviews (not the current dependency tree)

# Grove 0.8.2 dependency review - 26 October 2026

**Raw audit remains FAIL: four high entries from one Forge advisory plus Expo ancestry.** Official registry Forge1.4.0 is still latest; the advisory lists no patched release, and PR1152 remains open. Even latest Expo58.0.19 -> CLI58.1.15 and certificate library0.0.7 require Forge^1.4.0. An SDK upgrade would retain this root issue. npm's suggested forced Expo44.0.6 downgrade is not a compatible remediation for this SDK57 app.

No dependency version, package name, advisory filter or mitigation contents were changed. The exact installed mitigation guard and all14 actual-consumer security regressions pass again. This is bounded protection against the covered malformed encodings, not a zero-findings audit or cryptographic certification. Current registry responses, audit and regression output are in evidence/0.8.2/. Prior analyses remain below. [Official advisory](https://github.com/advisories/GHSA-86w9-cpqp-85rv), [upstream proposed fix](https://github.com/digitalbazaar/forge/pull/1152).

# Grove 0.8 dependency checkpoint - 25 October 2026

The fresh 0.8 audit remains FAIL: four high Forge/Expo entries, zero moderate/critical. Package dependency versions, official Zod override and six mitigation files are unchanged. Fourteen security regressions pass. No finding was suppressed, renamed or hidden. The advisory still reports no official patched version: https://github.com/advisories/GHSA-86w9-cpqp-85rv . The detailed 0.7 differential below is historical with unchanged patch inputs, not a new experiment. See evidence/0.8.0/dependency-audit.json and local-check.txt for this candidate.

# Dependency review - Grove 0.7.0, 25 October 2026

**Raw audit remains FAIL: four high entries, zero moderate/critical.** These are one unresolved Forge advisory and its Expo ancestry, not four independent flaws. Registry/latest Expo CLI 58.1.15 still requires node-forge ^1.4.0 and certificate library ^0.0.7; Forge 1.4.0 remains the latest observed release and GHSA-86w9-cpqp-85rv reports no official patched version. A forced Expo44/RN downgrade, fake version, renamed fork or advisory exclusion would not be an acceptable remediation. No dependency version or the six existing patch-file contents changed in 0.7.

The installed Forge has the exact earlier reviewed DigestAlgorithm element-count backport. The dependency suite now has **14 passing cases**, adding low-exponent e=3 fixtures across SHA-256/384/512, extra nested children with/without NULL, Node/OpenSSL comparison and rejection through Expo's actual certificate consumer. An isolated counterfactual uses a SHA512-verified pristine npm Forge1.4.0 tarball and a separate copy of the actual Expo certificate library. Pristine Forge accepts 18 malformed signature fixtures and two malformed certificate fixtures; the app's patched resolution rejects all20. Both accept valid signatures and a valid certificate. Keys are disposable in-memory fixtures. These are malformed encodings created using test private keys, not a claim of a complete keyless forgery attack or independent cryptographic certification. See evidence/0.7.0/forge-differential.json and security-final.txt.

The full app/backend suite has **79 cases**, giving **93 automated cases total**. Raw audit and physical-device evidence remain separate. Official Zod4.6.7 override and compatible Expo patches remain. The braces advisory was withdrawn23October; its audit disappearance is not a new code fix. The retained original registry source lives only in work/grove070-forge-pristine, outside the app/source package. No production signing keys are copied into the package.

Sources: [Forge advisory](https://github.com/advisories/GHSA-86w9-cpqp-85rv), [proposed upstream fix](https://github.com/digitalbazaar/forge/pull/1152). Earlier evidence and history follow.

# Dependency review - Grove 0.6.0, 24 October 2026

**Raw audit remains FAIL: four high entries, zero moderate/critical.** Current evidence: evidence/0.6.0/dependency-audit-final.json. The four entries are node-forge and affected Expo tooling ancestry for GHSA-86w9-cpqp-85rv. Official node-forge 1.4.0 remains the latest observed registry release without an official advisory fix. The six existing exact braces/Forge patch files are unchanged; bounded RSA/interoperability regressions pass. This is not cryptographic certification or a clean upstream audit.

The braces advisory [GHSA-vfj7-8cjw-p6xm](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm) was withdrawn on 23 October as not practically exploitable. Its disappearance from the audit is an advisory change, not a newly fixed dependency. The existing bounded depth/AST guard remains as hardening; historical audit evidence is preserved below.

A newly updated [Zod advisory](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) affects versions before 4.6.6. A targeted @expo/cli override now uses official Zod **4.6.7** and its default v4 API. The actual two Expo plugin/MCP schema consumers passed isolated compatibility checks before installation, then installed regression tests. Constrained oversized arrays/sets/maps reject before per-element validation; normal values and strict command schemas work, and native JSON-schema conversion works. This is bounded consumer evidence; an optional live MCP server was not exercised. Unbounded collections still require caller input limits. The guard requires the one reviewed Zod resolution and exact version. No false version, hidden finding, renamed fork, forced Expo/RN downgrade or disabled build checks were used.

Current compatible notification patch: expo-notifications ~57.0.24. Expo Doctor passes 21/21. Expo remains ~57.0.31, React Native 0.86.3. Official Xcode tooling 4.0.0 uses Node native crypto and the UUID dependency remains absent. The full local suite is **75 app/backend + 13 dependency = 88 tests**; cloud results and artifact checks are recorded separately. Physical phone behavior remains NOT_RUN.

See [security/NOTICE.md](security/NOTICE.md), [Forge advisory](https://github.com/advisories/GHSA-86w9-cpqp-85rv), [Zod fix](https://github.com/colinhacks/zod/pull/6652), evidence/0.6.0/zod4-compatibility-experiment.json and registry-check.json.

## Historical Grove 0.3.1 review, 19-20 October 2026

The original audit had 23 affected entries: 15 high and eight moderate. The current raw `npm audit --json` has **15 high, zero moderate**. Eight entries were eliminated with the official UUID fix. The remaining two underlying flaws have reproducible local mitigations, but **the upstream audit remains FAIL / unresolved**. No finding was hidden and no package version was falsified.

| Underlying issue | Change | Verified scope |
| --- | --- | --- |
| UUID output-buffer bounds | Override xcode's UUID 7 dependency to official 11.1.1, preserving CommonJS | Invalid buffered v3/v5/v6 calls reject without partial writes; Xcode generates 1,000 distinct valid project IDs |
| Braces recursive AST overflow | Local parser-depth guard plus iterative validation before recursive compile/expand/stringify | Deep strings below the old character limit, direct deep ASTs and cycles reject with controlled errors; ordinary nesting/ranges/globs still work |
| Forge nested DigestAlgorithm elements | Local backport of the exact element-count condition proposed in upstream PR 1152 | Malformed RSA encoded signatures with and without NULL parameters reject; valid SHA-256/384/512 signatures work in both directions with Node crypto |

The tested registry's latest braces is 3.0.3 and node-forge is 1.4.0; both official advisories still list no patched release. The Forge pull request is open, not an accepted upstream release. Local patches are bounded mitigations pending upstream maintenance, not independent cryptographic certification. See [security/NOTICE.md](security/NOTICE.md) for limits, attribution and maintenance instructions.

The exact package versions, installation layout and six patched file hashes are verified by `scripts/dependency-security.cjs`. All targets are checked before any writes. Unknown contents or versions fail. Root postinstall reapplies patches; a separate EAS hook applies/checks them and runs the full app/backend/security suite before native compilation. The developer launch/build scripts and exports verify these protections. A negative install test confirms that an unreviewed file causes failure without partially applying other patches. If lifecycle scripts are deliberately skipped, explicit patch application and verification are required before using build tools.

A clean locked install restored the original vulnerable braces/Forge source. Three corresponding security tests then failed as expected, and passed after applying the patches. All eight final security regressions and 37 existing tests pass. TypeScript, 21/21 Expo Doctor and all platform JS exports pass. Native build/artifact status is tracked separately in VALIDATION.md.

The observed dependency paths are Expo/Metro/Xcode build tooling. This does not certify zero runtime exposure or every cryptographic/resource-exhaustion case. No forced Expo/React Native downgrade was used. The app keeps its pinned account SDK and Expo-compatible native dependencies.

Evidence under `evidence/0.3.1/`: npm-audit-before.json, npm-audit-after.json, dependency-triage.json, unpatched-regression-baseline.txt, clean-install.txt and checks.txt. The baseline already has the UUID override installed and demonstrates the remaining three braces/Forge regressions; it is not a claim that all final tests passed before remediation.

Sources: [UUID advisory](https://github.com/advisories/GHSA-w5hq-g745-h8pq), [UUID 11.1.1](https://github.com/uuidjs/uuid/releases/tag/v11.1.1), [braces advisory](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm), [Forge advisory](https://github.com/advisories/GHSA-86w9-cpqp-85rv), [Forge PR 1152](https://github.com/digitalbazaar/forge/pull/1152), [EAS lifecycle hooks](https://docs.expo.dev/build-reference/npm-hooks/).


Final registry/audit recheck on 20 October 2026 (Asia/Karachi): latest official braces 3.0.3, node-forge 1.4.0; raw audit remains 15 high, zero moderate. See evidence/0.3.1/npm-audit-final-2026-10-20.json and dependency-triage.json.

Grove 0.4 recheck on 21 October 2026 (Asia/Karachi): the locked tree still reports 15 high, zero moderate/critical; npm audit exits 1. Registry lookups still return braces 3.0.3 and node-forge 1.4.0. No dependency or patch versions changed. The current 55 app/backend tests and eight dependency regressions pass; native build/artifact and phone evidence remain separate. See evidence/0.4.0/dependency-audit-2026-10-21.json. Upstream audit status remains FAIL despite the tested local mitigations.


## 0.4.1 follow-up - 21 October 2026

**Requested zero-findings remediation remains BLOCKED by upstream fixes. Raw audit: FAIL, 15 high.** There were no dependency-version changes in this follow-up. Current registry and primary-source advisory checks still find braces 3.0.3 and node-forge 1.4.0 as latest, with no official patched releases. Micromatch 4.0.8 still requires braces; the latest Expo CLI 58.1.13 and code-signing-certificates 0.0.7 still require node-forge. Upgrading to Expo 58 does not remove both root flaws. The audit proposes Expo 44.0.6 / React Native 0.72.17 major downgrades; these are not compatible maintenance fixes for this Expo 57 / RN 0.86 app. A non-mutating audit-fix dry run retained all 15 findings. No forced downgrade, advisory exclusion, renamed fork or artificial version bump was applied.

The patch guard now additionally verifies the actual dependency resolution paths used by the installed Expo CLI, Expo certificate library and micromatch. It refuses an alternate unpatched copy and checks the Xcode UUID override before applying any pending patches. Eleven dependency regressions cover these paths, top-level/array braces helpers, the original attack inputs, UUID bounds and an actual Expo-generated in-memory certificate/manifest signature checked by Node crypto. Keys and certificates generated by this regression are temporary memory-only fixtures, never account or APK signing credentials.

The protections remain local mitigations with bounded regression evidence. A zero scanner count is not claimed. Evidence is in evidence/0.4.1/: dependency-audit-before.json, audit-fix-dry-run.json, registry-check.json, local-check.txt and clean-install reports. The install experiment deliberately starts with unmodified upstream source, demonstrates failing exploit regressions, then applies the reviewed patches and reruns the full dependency suite. Completion is recorded only after the experiment finishes.

The completed clean-install experiment reproduced four failing unpatched attack regressions. The six reviewed patch files then produced eleven passing dependency regressions. A separate Android source map listed 881 sources and no braces, node-forge, micromatch or Expo certificate package modules in that app export. See clean-install-comparison.json and android-module-graph.json. This is bounded JavaScript exposure evidence, not a complete native/supply-chain or independent cryptographic audit; raw audit remains FAIL, 15 high.


## 0.5.0 compatibility/security follow-up - 22 October 2026

The fresh Expo Doctor check initially reported Expo 57.0.30 and expo-sharing 57.0.23 behind the compatible 57.0.31/57.0.24 patches. The initial build submission was interrupted before a build ID was created; the account's project build list still showed 0.4.1 as newest. The compatible patch update also moved Expo CLI to 57.0.32 and Xcode project tooling to official xcode 4.0.0. Xcode 4 removes its UUID package and delegates to Node native crypto.randomUUID(); the obsolete UUID override was removed. The previous strict guard rejected that unreviewed tree before patches/build proceeded. After source review, the guard checks the actual Expo config-plugin consumer, Xcode 4.0.0 and absence of every locked UUID copy. The replacement regression exercises native crypto delegation and collision retry; ID format/uniqueness coverage remains. No previous evidence is rewritten to claim this happened in 0.4.1.

The six braces/Forge patch files are unchanged. Fresh raw audit still exits 1 with 15 high entries, zero moderate/critical; zero-findings remediation remains unresolved. No major Expo/RN downgrade, advisory exclusion, artificial package version or renamed fork was used. Final local/cloud results are recorded separately in evidence/0.5.0/; no source/compilation check proves physical-phone reliability.
