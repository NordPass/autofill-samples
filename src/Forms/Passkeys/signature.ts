import type { IStoredPublicKey } from './types';
import { decodeCbor } from './responseDecoder/cbor';
import { COSE_ALGORITHM_NAMES, CoseAlgorithm } from './types';

export interface ISignatureCheck {
  /** True only when the check ran and failed. A signature that was not checked does not fail. */
  isInvalid: boolean;
  text: string;
}

interface IVerifier {
  importParams: AlgorithmIdentifier | EcKeyImportParams | RsaHashedImportParams;
  verifyParams: AlgorithmIdentifier | EcdsaParams;
  /** ECDSA only: WebAuthn sends an ASN.1 DER signature, WebCrypto takes r and s at this fixed size. */
  integerSize?: number;
}

const ecdsa = (namedCurve: string, hash: string, integerSize: number): IVerifier => ({
  importParams: { name: 'ECDSA', namedCurve },
  verifyParams: { name: 'ECDSA', hash },
  integerSize,
});

const named = (name: string): IVerifier => ({ importParams: { name }, verifyParams: { name } });

const VERIFIERS: Partial<Record<number, IVerifier>> = {
  [CoseAlgorithm.ES256]: ecdsa('P-256', 'SHA-256', 32),
  [CoseAlgorithm.ES384]: ecdsa('P-384', 'SHA-384', 48),
  [CoseAlgorithm.ES512]: ecdsa('P-521', 'SHA-512', 66),
  [CoseAlgorithm.EDDSA]: named('Ed25519'),
  [CoseAlgorithm.RS256]: {
    importParams: { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    verifyParams: { name: 'RSASSA-PKCS1-v1_5' },
  },
  [CoseAlgorithm.ML_DSA_44]: named('ML-DSA-44'),
  [CoseAlgorithm.ML_DSA_65]: named('ML-DSA-65'),
  [CoseAlgorithm.ML_DSA_87]: named('ML-DSA-87'),
};

const COSE_CURVES: Partial<Record<number, string>> = {
  1: 'P-256',
  2: 'P-384',
  3: 'P-521',
  6: 'Ed25519',
};

const algorithmName = (alg: number) => COSE_ALGORITHM_NAMES[alg as CoseAlgorithm] ?? String(alg);

const toBase64Url = (bytes: Uint8Array): string =>
  // @ts-expect-error -- TypeScript types does not include this function
  bytes.toBase64({ alphabet: 'base64url', omitPadding: true });

/** Turns the COSE key of an attestation into a JWK, the form WebCrypto imports for every key type. */
const coseToPublicKey = (key: unknown): IStoredPublicKey => {
  if (!(key instanceof Map)) {
    throw new TypeError('Credential public key is not a CBOR map');
  }

  const alg = key.get(3);
  if (typeof alg !== 'number') {
    throw new TypeError('Credential public key has no algorithm');
  }

  const bytes = (label: number) => {
    const value = key.get(label);
    if (!(value instanceof Uint8Array)) {
      throw new TypeError(`Credential public key has no bytes at label ${label}`);
    }

    return toBase64Url(value);
  };

  switch (key.get(1)) {
    case 1:
      return { alg, jwk: { kty: 'OKP', crv: COSE_CURVES[key.get(-1)], x: bytes(-2) } };
    case 2:
      return {
        alg,
        jwk: { kty: 'EC', crv: COSE_CURVES[key.get(-1)], x: bytes(-2), y: bytes(-3) },
      };
    case 3:
      return { alg, jwk: { kty: 'RSA', n: bytes(-1), e: bytes(-2) } };
    case 7:
      return {
        alg,
        jwk: { kty: 'AKP', alg: algorithmName(alg), pub: bytes(-1) } as JsonWebKey,
      };
    default:
      throw new TypeError(`Unsupported credential public key type ${key.get(1)}`);
  }
};

const AAGUID_END = 53;

/** Reads the COSE key that follows the AAGUID and credential ID in authenticator data. */
const readCoseKey = (authData: Uint8Array) => {
  if (!(authData[32] & 0x40)) {
    throw new TypeError('Authenticator data has no attested credential data');
  }

  const credentialIdLength = new DataView(
    authData.buffer,
    authData.byteOffset + AAGUID_END,
    2,
  ).getUint16(0);

  return decodeCbor(authData, AAGUID_END + 2 + credentialIdLength).value;
};

/** Converts `SEQUENCE { INTEGER r, INTEGER s }` into r and s, each left-padded to `size` bytes. */
const derToRaw = (der: Uint8Array, size: number) => {
  const raw = new Uint8Array(size * 2);
  // A sequence longer than 127 bytes has its length in extra bytes (P-521 signatures).
  let offset = der[1] & 0x80 ? 2 + (der[1] & 0x7f) : 2;

  for (const end of [size, size * 2]) {
    const length = der[offset + 1];
    const integer = der.subarray(offset + 2, offset + 2 + length);
    // DER adds a zero byte when the top bit is set and drops leading zero bytes otherwise.
    const trimmed = integer.subarray(Math.max(0, integer.length - size));
    raw.set(trimmed, end - trimmed.length);
    offset += 2 + length;
  }

  return raw;
};

const toBytes = (buffer: ArrayBuffer | Uint8Array) => new Uint8Array(buffer);

/** What an authenticator signs: authenticator data followed by the SHA-256 of clientDataJSON. */
const getSignedData = async (authData: Uint8Array, clientDataJSON: ArrayBuffer) => {
  const hash = toBytes(await crypto.subtle.digest('SHA-256', clientDataJSON));
  const data = new Uint8Array(authData.length + hash.length);
  data.set(authData);
  data.set(hash, authData.length);

  return data;
};

const verify = async (
  { alg, jwk }: IStoredPublicKey,
  signature: Uint8Array<ArrayBuffer>,
  data: Uint8Array<ArrayBuffer>,
): Promise<ISignatureCheck> => {
  const verifier = VERIFIERS[alg];
  const name = algorithmName(alg);
  if (!verifier) {
    return {
      isInvalid: false,
      text: `⚠️ not checked: algorithm ${name} is not known to this page`,
    };
  }

  try {
    const key = await crypto.subtle.importKey('jwk', jwk, verifier.importParams, false, ['verify']);
    const isValid = await crypto.subtle.verify(
      verifier.verifyParams,
      key,
      verifier.integerSize ? derToRaw(signature, verifier.integerSize) : signature,
      data,
    );

    return { isInvalid: !isValid, text: isValid ? `✅ valid (${name})` : `❌ invalid (${name})` };
  } catch (err) {
    // Anything but a missing algorithm is a key or signature the browser refused, so it fails.
    return err instanceof DOMException && err.name === 'NotSupportedError'
      ? { isInvalid: false, text: `⚠️ not checked: this browser cannot verify ${name}` }
      : { isInvalid: true, text: `❌ invalid (${name}): ${err}` };
  }
};

export const checkAssertionSignature = async (
  publicKey: IStoredPublicKey,
  response: AuthenticatorAssertionResponse,
) =>
  verify(
    publicKey,
    toBytes(response.signature),
    await getSignedData(toBytes(response.authenticatorData), response.clientDataJSON),
  );

/**
 * Reads the public key of a new passkey and checks the attestation signature when the passkey
 * signed it itself. The key is returned even when there is nothing to check, for later sign-ins.
 */
export const checkAttestation = async (
  response: AuthenticatorAttestationResponse,
): Promise<{ publicKey?: IStoredPublicKey; signature: ISignatureCheck }> => {
  try {
    const attestation = decodeCbor(toBytes(response.attestationObject)).value;
    const authData = attestation instanceof Map ? attestation.get('authData') : undefined;
    if (!(attestation instanceof Map) || !(authData instanceof Uint8Array)) {
      throw new TypeError('Attestation object has no authenticator data');
    }

    const publicKey = coseToPublicKey(readCoseKey(authData));
    const format = attestation.get('fmt');
    const statement = attestation.get('attStmt');

    if (format === 'none') {
      return {
        publicKey,
        signature: { isInvalid: false, text: 'none to check (attestation format "none")' },
      };
    }

    if (format === 'packed' && statement instanceof Map && !statement.has('x5c')) {
      const signature = statement.get('sig');
      if (statement.get('alg') !== publicKey.alg || !(signature instanceof Uint8Array)) {
        return {
          publicKey,
          signature: {
            isInvalid: true,
            text: '❌ invalid: statement does not match the passkey key',
          },
        };
      }

      return {
        publicKey,
        signature: await verify(
          publicKey,
          toBytes(signature),
          await getSignedData(authData, response.clientDataJSON),
        ),
      };
    }

    // shortcut: attestation signed by a certificate (packed with x5c, tpm, fido-u2f) is not checked, add certificate parsing when a tester needs it.
    return {
      publicKey,
      signature: {
        isInvalid: false,
        text: `⚠️ not checked: "${format}" attestation is signed by a certificate`,
      },
    };
  } catch (err) {
    return { signature: { isInvalid: true, text: `❌ could not read the attestation: ${err}` } };
  }
};
