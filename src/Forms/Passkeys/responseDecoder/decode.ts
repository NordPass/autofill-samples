import { COSE_ALGORITHM_NAMES } from '../types';
import { decodeCbor } from './cbor';

const decoder = new TextDecoder();

export const fromBase64Url = (value: string): Uint8Array => {
  const normalized = value.replaceAll('-', '+').replaceAll('_', '/');
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
  const binary = atob(padded);

  return Uint8Array.from(binary, char => char.codePointAt(0) ?? 0);
};

const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');

/** Hashes and keys are long, so only a prefix is shown for large byte strings. */
const MAX_SHOWN_BYTES = 48;

export const describeBytes = (bytes: Uint8Array) =>
  bytes.length > MAX_SHOWN_BYTES
    ? `${toHex(bytes.slice(0, MAX_SHOWN_BYTES))}... (${bytes.length} bytes)`
    : `${toHex(bytes)} (${bytes.length} bytes)`;

const COSE_KEY_TYPES: Record<number, string> = {
  1: 'OKP',
  2: 'EC2',
  3: 'RSA',
  7: 'AKP (ML-DSA)',
};

const COSE_CURVES: Record<number, string> = {
  1: 'P-256',
  2: 'P-384',
  3: 'P-521',
  6: 'Ed25519',
};

/** COSE labels below -1 differ per key type, so they are named by the key type. */
const COSE_PARAMETERS: Record<number, Record<number, string>> = {
  1: { [-1]: 'crv', [-2]: 'x' },
  2: { [-1]: 'crv', [-2]: 'x', [-3]: 'y' },
  3: { [-1]: 'n', [-2]: 'e' },
  7: { [-1]: 'pub' },
};

const isBytes = (value: unknown): value is Uint8Array => value instanceof Uint8Array;

const describeCoseKey = (key: unknown) => {
  if (!(key instanceof Map)) {
    return { error: 'COSE key is not a CBOR map' };
  }

  const kty = key.get(1);
  const alg = key.get(3);
  const parameters = typeof kty === 'number' ? (COSE_PARAMETERS[kty] ?? {}) : {};
  const decoded: Record<string, unknown> = {
    kty: typeof kty === 'number' ? `${COSE_KEY_TYPES[kty] ?? 'Unknown'} (${kty})` : kty,
    alg:
      typeof alg === 'number'
        ? `${COSE_ALGORITHM_NAMES[alg as keyof typeof COSE_ALGORITHM_NAMES] ?? 'Unknown'} (${alg})`
        : alg,
  };

  key.forEach((value, label) => {
    if (label === 1 || label === 3) {
      return;
    }

    const name =
      typeof label === 'number' ? (parameters[label] ?? `label ${label}`) : String(label);
    if (name === 'crv' && typeof value === 'number') {
      decoded[name] = `${COSE_CURVES[value] ?? 'Unknown'} (${value})`;
    } else {
      decoded[name] = isBytes(value) ? describeBytes(value) : value;
    }
  });

  return decoded;
};

const describeFlags = (flags: number) => ({
  value: `0b${flags.toString(2).padStart(8, '0')}`,
  userPresent: Boolean(flags & 0x01),
  userVerified: Boolean(flags & 0x04),
  backupEligible: Boolean(flags & 0x08),
  backupState: Boolean(flags & 0x10),
  attestedCredentialData: Boolean(flags & 0x40),
  extensionData: Boolean(flags & 0x80),
});

const AUTHENTICATOR_DATA_HEADER_LENGTH = 37;
const AAGUID_LENGTH = 16;

export const parseAuthenticatorData = (data: Uint8Array) => {
  if (data.length < AUTHENTICATOR_DATA_HEADER_LENGTH) {
    throw new Error(`authenticatorData is too short (${data.length} bytes, at least 37 needed)`);
  }

  const flags = data[32];
  const signCount = new DataView(data.buffer, data.byteOffset + 33, 4).getUint32(0);
  const result: Record<string, unknown> = {
    rpIdHash: toHex(data.slice(0, 32)),
    flags: describeFlags(flags),
    signCount,
  };

  let offset = AUTHENTICATOR_DATA_HEADER_LENGTH;

  if (flags & 0x40) {
    if (data.length < offset + AAGUID_LENGTH + 2) {
      throw new Error('Attested credential data is truncated');
    }
    const aaguid = data.slice(offset, offset + AAGUID_LENGTH);
    offset += AAGUID_LENGTH;
    const credentialIdLength = new DataView(data.buffer, data.byteOffset + offset, 2).getUint16(0);
    offset += 2;
    if (data.length < offset + credentialIdLength) {
      throw new Error('Credential ID is truncated');
    }
    const credentialId = data.slice(offset, offset + credentialIdLength);
    offset += credentialIdLength;
    const publicKey = decodeCbor(data, offset);
    offset = publicKey.offset;

    result.attestedCredentialData = {
      aaguid: toHex(aaguid),
      credentialId: describeBytes(credentialId),
      credentialPublicKey: describeCoseKey(publicKey.value),
    };
  }

  if (flags & 0x80) {
    result.extensions = describeValue(decodeCbor(data, offset).value);
  }

  return result;
};

/** Turns CBOR output into plain JSON-friendly values. */
const describeValue = (value: unknown): unknown => {
  if (isBytes(value)) {
    return describeBytes(value);
  }
  if (Array.isArray(value)) {
    return value.map(describeValue);
  }
  if (value instanceof Map) {
    return Object.fromEntries(
      Array.from(value, ([key, item]) => [String(key), describeValue(item)]),
    );
  }

  return value;
};

const parseClientDataJson = (encoded: string) => {
  const text = decoder.decode(fromBase64Url(encoded));

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return { error: 'clientDataJSON is not valid JSON', text };
  }
};

const parseAttestationObject = (encoded: string) => {
  const decoded = decodeCbor(fromBase64Url(encoded)).value;
  if (!(decoded instanceof Map)) {
    throw new Error('attestationObject is not a CBOR map');
  }

  const authData = decoded.get('authData');

  return {
    fmt: decoded.get('fmt'),
    attStmt: describeValue(decoded.get('attStmt')),
    authData: isBytes(authData) ? parseAuthenticatorData(authData) : 'missing authData',
  };
};

interface IPasskeyResponseJson {
  id?: string;
  rawId?: string;
  type?: string;
  authenticatorAttachment?: string;
  clientExtensionResults?: unknown;
  response?: {
    clientDataJSON?: string;
    attestationObject?: string;
    authenticatorData?: string;
    signature?: string;
    userHandle?: string;
    transports?: string[];
    publicKey?: string;
    publicKeyAlgorithm?: number;
  };
}

/**
 * Decodes the JSON form of a PublicKeyCredential (what `credential.toJSON()` returns, with
 * binary values as base64url strings). Throws an Error with a readable message on bad input.
 */
export const decodePasskeyResponse = (input: string) => {
  let parsed: IPasskeyResponseJson;
  try {
    parsed = JSON.parse(input) as IPasskeyResponseJson;
  } catch {
    throw new Error('Input is not valid JSON');
  }

  const response = parsed?.response;
  if (!response || typeof response !== 'object') {
    throw new Error('Missing "response" object. Paste the JSON of a PublicKeyCredential.');
  }

  const ceremony = response.attestationObject ? 'create' : 'get';
  const { clientDataJSON, attestationObject, authenticatorData, signature, userHandle } = response;
  const output: Record<string, unknown> = {
    ceremony,
    id: parsed.id,
    type: parsed.type,
    authenticatorAttachment: parsed.authenticatorAttachment,
  };

  if (clientDataJSON) {
    output.clientDataJSON = parseClientDataJson(clientDataJSON);
  }

  if (attestationObject) {
    output.attestationObject = parseAttestationObject(attestationObject);
  }

  if (authenticatorData) {
    output.authenticatorData = parseAuthenticatorData(fromBase64Url(authenticatorData));
  }

  if (response.publicKeyAlgorithm !== undefined) {
    const alg = response.publicKeyAlgorithm;
    output.publicKeyAlgorithm = `${COSE_ALGORITHM_NAMES[alg as keyof typeof COSE_ALGORITHM_NAMES] ?? 'Unknown'} (${alg})`;
  }

  if (response.publicKey) {
    output.publicKey = describeBytes(fromBase64Url(response.publicKey));
  }

  if (response.transports) {
    output.transports = response.transports;
  }

  if (signature) {
    output.signature = describeBytes(fromBase64Url(signature));
  }

  if (userHandle) {
    output.userHandle = describeBytes(fromBase64Url(userHandle));
  }

  if (parsed.clientExtensionResults !== undefined) {
    output.clientExtensionResults = parsed.clientExtensionResults;
  }

  if (!clientDataJSON && !attestationObject && !authenticatorData) {
    throw new Error('The response has no clientDataJSON, attestationObject or authenticatorData');
  }

  return output;
};
