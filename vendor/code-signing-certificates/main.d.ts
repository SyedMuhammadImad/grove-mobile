import { KeyObject, X509Certificate } from 'node:crypto';
import { X509Certificate as ParsedCertificate, Pkcs10CertificateRequest } from '@peculiar/x509';
export interface KeyPair { privateKey: KeyObject; publicKey: KeyObject }
export interface Certificate {
  readonly native: X509Certificate;
  readonly parsed: ParsedCertificate;
  readonly publicKey: KeyObject;
  readonly validity: { readonly notBefore: Date; readonly notAfter: Date };
  readonly subject: { getField(name: string): { value: string } | null };
}
export declare const expoProjectInformationOID: string;
export declare function generateKeyPair(): KeyPair;
export declare function convertKeyPairToPEM(pair: KeyPair): { privateKeyPEM: string; publicKeyPEM: string };
export declare function convertKeyPairPEMToKeyPair(pair: { privateKeyPEM: string; publicKeyPEM: string }): KeyPair;
export declare function convertPublicKeyPEMToPublicKey(pem: string): KeyObject;
export declare function convertPrivateKeyPEMToPrivateKey(pem: string): KeyObject;
export declare function convertCertificatePEMToCertificate(pem: string | Buffer): Certificate;
export declare function convertCertificateToCertificatePEM(cert: Certificate): string;
export declare function convertCSRPEMToCSR(pem: string | Buffer): Pkcs10CertificateRequest;
export declare function convertCSRToCSRPEM(csr: Pkcs10CertificateRequest): string;
export declare function generateSelfSignedCodeSigningCertificate(params: { keyPair: KeyPair; validityNotBefore: Date; validityNotAfter: Date; commonName: string }): Promise<Certificate>;
export declare function validateSelfSignedCertificate(cert: Certificate, pair: KeyPair): void;
export declare function signBufferRSASHA256AndVerify(privateKey: KeyObject, certificate: Certificate, bufferToSign: Buffer): string;
export declare function generateCSR(pair: KeyPair, commonName: string): Promise<Pkcs10CertificateRequest>;
export declare function generateDevelopmentCertificateFromCSR(issuerPrivateKey: KeyObject, issuerCertificate: Certificate, csr: Pkcs10CertificateRequest, appId: string, scopeKey: string): Promise<Certificate>;
