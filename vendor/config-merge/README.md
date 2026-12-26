# @grove/config-merge

An independent, dependency-free CommonJS merge implementation for the deepmerge API used by Expo configuration tools. Installed under the `deepmerge` request name through an explicit npm override. This is a replacement implementation, not an upstream version update or a renamed copy of the vulnerable runtime.

Supports object/array cloning, enumerable symbols, `all`, `arrayMerge`, `customMerge`, `isMergeableObject`, and `clone: false`. Date/RegExp/React element values remain atomic. Every destination write defines a data property, including hostile keys on target objects. Inherited/non-enumerable source collisions with target properties follow the legacy API's skip rule. Nesting beyond 100 levels throws a controlled error; this intentional bound also rejects cycles. Custom callbacks are trusted caller code.

The CommonJS entry is for Node-based build tooling. There is no upstream UMD file or browser script entry. Tests compare benign results with the preserved MIT-licensed upstream fixture and reproduce its prototype-poisoning exploit separately. Do not imply a registry-clean audit proves universal security. Maintain the source, package hash, consumer-resolution guard and tests together.
