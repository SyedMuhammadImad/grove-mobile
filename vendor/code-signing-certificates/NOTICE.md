Grove local port of Expo code signing. Not an official Expo release.
Upstream @expo/cli 57.0.32 and @expo/code-signing-certificates 0.0.6 are MIT licensed; licenses retained.
node-forge is removed, not renamed or bundled. RSA primitives and signature verification use Node crypto/OpenSSL and native WebCrypto.
@peculiar/x509 2.2.0 supplies ASN.1 certificate/CSR handling. Certificate/CSR generation is now asynchronous.
The CLI CSR call is awaited and iOS identity parsing uses the new certificate API. Other CLI code is unchanged.
The public package names are preserved only for Expo dependency resolution. Fork versions carry explicit +grove.1 metadata.
The optional router peer is constrained to SDK 57 to avoid npm selecting an incompatible SDK 58 peer.
This is a project-maintained compatibility port, not a universal drop-in replacement for Forge.
