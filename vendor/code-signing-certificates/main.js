'use strict';
// Grove's explicit Expo API port. RSA operations use Node/OpenSSL, never Forge.
require('reflect-metadata');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const x509 = require('@peculiar/x509');
const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
const expoProjectInformationOID = '1.2.840.113556.1.8000.2554.43437.254.128.102.157.7894389.20439.2.1';
const rsa = key => {
  assert.equal(key.asymmetricKeyType, 'rsa', 'Expo code signing requires an RSA key');
  return key;
};
const convertPublicKeyPEMToPublicKey = pem => rsa(crypto.createPublicKey(pem));
const convertPrivateKeyPEMToPrivateKey = pem => rsa(crypto.createPrivateKey(pem));
const generateKeyPair = () => crypto.generateKeyPairSync('rsa', { modulusLength: 2048, publicExponent: 65537 });
const convertKeyPairToPEM = ({ privateKey, publicKey }) => ({
  privateKeyPEM: rsa(privateKey).export({ format: 'pem', type: 'pkcs1' }).toString(),
  publicKeyPEM: rsa(publicKey).export({ format: 'pem', type: 'spki' }).toString(),
});
const convertKeyPairPEMToKeyPair = ({ privateKeyPEM, publicKeyPEM }) => ({
  privateKey: convertPrivateKeyPEMToPrivateKey(privateKeyPEM),
  publicKey: convertPublicKeyPEMToPublicKey(publicKeyPEM),
});
function boundedInput(input) {
  assert.ok(typeof input === 'string' || Buffer.isBuffer(input), 'Expected PEM or DER certificate');
  assert.ok(Buffer.byteLength(input) <= 1024 * 1024, 'Certificate or CSR exceeds 1 MiB');
  return input;
}
function convertCertificatePEMToCertificate(pem) {
  const native = new crypto.X509Certificate(boundedInput(pem));
  const parsed = new x509.X509Certificate(native.raw);
  // Only these fields are consumed by Expo CLI. No imitation of Forge math APIs.
  return Object.freeze({
    native, parsed, publicKey: native.publicKey,
    validity: Object.freeze({ notBefore: native.validFromDate, notAfter: native.validToDate }),
    subject: Object.freeze({ getField(name) {
      const value = parsed.subjectName.getField(name)[0];
      return value === undefined ? null : { value };
    } }),
  });
}
const convertCertificateToCertificatePEM = cert => cert.native.toString();
const convertCSRPEMToCSR = pem => new x509.Pkcs10CertificateRequest(boundedInput(pem));
const convertCSRToCSRPEM = csr => csr.toString('pem');
const publicDER = key => rsa(key.type === 'private' ? crypto.createPublicKey(key) : key).export({ format: 'der', type: 'spki' });
function assertKeyPair({ privateKey, publicKey }) {
  assert.ok(publicDER(privateKey).equals(publicDER(publicKey)), 'keyPair key mismatch');
}
async function webKeys(pair) {
  assertKeyPair(pair);
  const [privateKey, publicKey] = await Promise.all([
    crypto.webcrypto.subtle.importKey('pkcs8', pair.privateKey.export({ format: 'der', type: 'pkcs8' }), algorithm, false, ['sign']),
    crypto.webcrypto.subtle.importKey('spki', publicDER(pair.publicKey), algorithm, true, ['verify']),
  ]);
  return { privateKey, publicKey };
}
const signingExtensions = () => [
  new x509.KeyUsagesExtension(x509.KeyUsageFlags.digitalSignature, true),
  new x509.ExtendedKeyUsageExtension(['1.3.6.1.5.5.7.3.3'], true),
];
const serial = () => '01' + crypto.randomBytes(16).toString('hex');
async function generateSelfSignedCodeSigningCertificate({ keyPair, validityNotBefore, validityNotAfter, commonName }) {
  assert.ok(Number.isFinite(+validityNotBefore) && Number.isFinite(+validityNotAfter) && validityNotAfter > validityNotBefore,
    'validityNotAfter must be later than validityNotBefore');
  const cert = await x509.X509CertificateGenerator.createSelfSigned({
    serialNumber: serial(), name: [{ CN: [commonName] }], keys: await webKeys(keyPair),
    notBefore: validityNotBefore, notAfter: validityNotAfter,
    signingAlgorithm: algorithm, extensions: signingExtensions(),
  }, crypto.webcrypto);
  return convertCertificatePEMToCertificate(cert.toString('pem'));
}
function validateSelfSignedCertificate(certificate, keyPair) {
  // Reparse the signed bytes, so callers cannot substitute mutable decoded fields.
  const { native, parsed, validity } = convertCertificatePEMToCertificate(certificate.native.raw);
  assert.equal(native.issuer, native.subject, 'Certificate is not self-signed');
  const now = Date.now();
  assert.ok(+validity.notBefore <= now && now <= +validity.notAfter, 'Certificate validity expired');
  const usage = parsed.getExtension('2.5.29.15');
  assert.ok(usage && (usage.usages & x509.KeyUsageFlags.digitalSignature), 'X509v3 Key Usage: Digital Signature not present');
  const extended = parsed.getExtension('2.5.29.37');
  assert.ok(extended && extended.usages.includes('1.3.6.1.5.5.7.3.3'), 'X509v3 Extended Key Usage: Code Signing not present');
  assert.ok(native.verify(rsa(native.publicKey)), 'Certificate signature not valid');
  assert.ok(publicDER(native.publicKey).equals(publicDER(keyPair.publicKey)), 'Certificate public key does not match key pair public key');
  assertKeyPair(keyPair);
}
function signBufferRSASHA256AndVerify(privateKey, certificate, bufferToSign) {
  assert.ok(Buffer.isBuffer(bufferToSign), 'Manifest must be a Buffer');
  const signature = crypto.sign('sha256', bufferToSign, { key: rsa(privateKey), padding: crypto.constants.RSA_PKCS1_PADDING });
  assert.ok(crypto.verify('sha256', bufferToSign, { key: rsa(certificate.native.publicKey), padding: crypto.constants.RSA_PKCS1_PADDING }, signature),
    'Signature generated with private key not valid for certificate');
  return signature.toString('base64');
}
async function generateCSR(keyPair, commonName) {
  return x509.Pkcs10CertificateRequestGenerator.create({ name: [{ CN: [commonName] }],
    keys: await webKeys(keyPair), signingAlgorithm: algorithm }, crypto.webcrypto);
}
async function generateDevelopmentCertificateFromCSR(issuerPrivateKey, issuerCertificate, csr, appId, scopeKey) {
  assert.ok(await csr.verify(crypto.webcrypto), 'CSR not self-signed');
  assertKeyPair({ privateKey: issuerPrivateKey, publicKey: issuerCertificate.native.publicKey });
  const notBefore = new Date(); notBefore.setDate(notBefore.getDate() - 1);
  const notAfter = new Date(notBefore); notAfter.setDate(notAfter.getDate() + 30);
  const signingKey = await crypto.webcrypto.subtle.importKey('pkcs8', rsa(issuerPrivateKey).export({ format: 'der', type: 'pkcs8' }), algorithm, false, ['sign']);
  const cert = await x509.X509CertificateGenerator.create({
    serialNumber: serial(), subject: csr.subjectName, issuer: issuerCertificate.parsed.subjectName,
    publicKey: csr.publicKey, signingKey, signingAlgorithm: algorithm, notBefore, notAfter,
    extensions: [...signingExtensions(), new x509.Extension(expoProjectInformationOID, false, Buffer.from(`${appId},${scopeKey}`, 'utf8'))],
  }, crypto.webcrypto);
  return convertCertificatePEMToCertificate(cert.toString('pem'));
}
module.exports = { expoProjectInformationOID, generateKeyPair, convertKeyPairToPEM, convertKeyPairPEMToKeyPair,
  convertPublicKeyPEMToPublicKey, convertPrivateKeyPEMToPrivateKey, convertCertificatePEMToCertificate,
  convertCertificateToCertificatePEM, convertCSRPEMToCSR, convertCSRToCSRPEM, generateSelfSignedCodeSigningCertificate,
  validateSelfSignedCertificate, signBufferRSASHA256AndVerify, generateCSR, generateDevelopmentCertificateFromCSR };
