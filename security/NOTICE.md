# Grove 0.8.3 security maintenance

node-forge and its former patch are removed from the installed app tree. Native Node crypto/OpenSSL and @peculiar/x509 replace the affected certificate implementation. See ../DEPENDENCY-REVIEW.md and ../vendor/README.md for the explicit local Expo forks, MIT licensing, reproducible tarballs and compatibility boundaries. Five braces hardening files remain, alongside the official Xcode 4.0.0 and Zod 4.6.7 checks. Historical Forge licensing and earlier versioned evidence are retained as history, not executable dependencies.

## Historical maintenance notes

# Local dependency security maintenance

These are local patches, not official upstream releases. The original package names and versions are retained so that `npm audit` continues to report unresolved upstream advisories. No finding is excluded and no package version is falsified.

- `uuid`: Expo 57.0.31 now brings official `xcode` 4.0.0, which removes the UUID dependency and uses Node native `crypto.randomUUID()`. The obsolete 11.1.1 override is removed. The guard rejects any UUID package reintroduced into this locked tree, checks Expo's actual Xcode consumer and requires reviewed Xcode 4.0.0. Regressions cover native crypto delegation, project-ID collision retry and generated-ID format/uniqueness. See [upstream replacement](https://github.com/apache/cordova-node-xcode/pull/153). Earlier versioned evidence retains the prior override tests.
- `braces` 3.0.3: the advisory below was withdrawn on 23 October 2026; this existing mitigation remains as bounded hardening. The local mitigation for [GHSA-vfj7-8cjw-p6xm](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm) limits parser nesting and checks AST depth iteratively before compile/expand/stringify recursion. Caller-supplied deep/cyclic ASTs are covered. Patterns exceeding 64 AST levels or 100,000 AST nodes fail with a controlled RangeError. This is an intentional compatibility limit, not a general guarantee against every resource-exhaustion pattern.
- `node-forge` 1.4.0: a local backport of the nested DigestAlgorithm child-count check proposed in [upstream PR 1152](https://github.com/digitalbazaar/forge/pull/1152), commit `ceba34402e329f0365134f23fe19898756527d65`. This PR remains open. The patch rejects extra ASN.1 children with and without NULL algorithm parameters; it does not replace the RSA algorithm. Negative tests construct malformed encoded signatures; valid SHA-256/384/512 signatures interoperate with Node crypto in both directions. This is bounded regression evidence, not independent cryptographic certification.

`patches.json` records exact expected original and patched SHA-256 hashes and full replacement files. `scripts/dependency-security.cjs` validates every target before writing any changes, accepts only the reviewed package versions and installation layout, and fails if files differ. `postinstall` reapplies patches after an ordinary install; EAS has a separate post-install hook that reapplies and tests them. `npm run check` and `npm run export` verify the installed patches. Do not use `--ignore-scripts` for builds without explicitly applying and checking these patches afterward.

The replacement file contents retain upstream copyright/license notices. Additional original license copies are in `licenses/`. Braces uses MIT; node-forge offers BSD-3-Clause or GPL-2.0, and this distribution uses its BSD option. Re-review or remove local patches when official fixes arrive; an unexpected upstream update must fail rather than silently leave code unpatched.

In 0.4.1 the guard also checks the resolved Forge copies for Expo CLI/certificates, braces for micromatch, and the actual Xcode UUID version before applying any writes. An unpatched alternate consumer copy or a UUID override change fails installation/build verification. The expanded suite includes an Expo certificate/manifest signature interoperability check. These checks do not clear the upstream audit.


## Grove 0.6 dependency update

Official Zod 4.6.7 is selected only for @expo/cli through a targeted override. This is the real default v4 implementation, not a v3 re-export or altered package version. Thirteen dependency regressions now include actual Expo schema consumers and pre-element bounds for constrained arrays/sets/maps. See ../DEPENDENCY-REVIEW.md for limits. Current raw audit is four high Forge/tooling entries and remains FAIL; braces withdrawal and an official Zod fix must not be credited to the earlier local patches.


## Grove 0.7 verification extension

Patch contents and upstream versions are unchanged. Fourteen dependency regressions now include low-exponent RSA malformed encodings and Expo certificate rejection. The isolated pristine/patched differential rejects all20 malformed fixtures only after the reviewed patch; valid signatures/certificates work in both. Fixture private keys are generated in memory and never saved. The upstream advisory still has no official patched release and raw audit remains FAIL, four high. This is bounded evidence, not general cryptographic certification.
