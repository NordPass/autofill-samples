import { fromBase64Url } from './decode';

export type TPasskeyType = 'device-bound' | 'synced';
export type TCeremony = 'create' | 'get';
export type TFlow = 'security-key' | 'local-manager' | 'nearby-device';

export const PASSKEY_TYPES: Array<{ value: TPasskeyType; label: string }> = [
  { value: 'device-bound', label: 'Device-bound' },
  { value: 'synced', label: 'Synced' },
];

export const CEREMONIES: Array<{ value: TCeremony; label: string }> = [
  { value: 'create', label: 'Create' },
  { value: 'get', label: 'Get' },
];

export const FLOWS: Array<{ value: TFlow; label: string }> = [
  { value: 'security-key', label: 'Security Key' },
  { value: 'local-manager', label: 'Local Credential Manager' },
  { value: 'nearby-device', label: 'Nearby Device' },
];

interface IFlowProfile {
  attachment: 'platform' | 'cross-platform';
  transports: string[];
  aaguid: Uint8Array;
}

const FLOW_PROFILES: Record<TFlow, IFlowProfile> = {
  'security-key': {
    attachment: 'cross-platform',
    transports: ['usb', 'nfc'],
    // A made-up AAGUID, so the sample does not claim to be a real authenticator model.
    aaguid: Uint8Array.from({ length: 16 }, (_, index) => 0xa0 + index),
  },
  'local-manager': {
    attachment: 'platform',
    transports: ['internal'],
    aaguid: new Uint8Array(16),
  },
  'nearby-device': {
    attachment: 'cross-platform',
    transports: ['hybrid'],
    aaguid: new Uint8Array(16),
  },
};

const ES256 = -7;
const FLAG_USER_PRESENT = 0x01;
const FLAG_USER_VERIFIED = 0x04;
const FLAG_BACKUP_ELIGIBLE = 0x08;
const FLAG_BACKUP_STATE = 0x10;
const FLAG_ATTESTED_CREDENTIAL_DATA = 0x40;

const concat = (...parts: Array<ArrayLike<number>>) =>
  Uint8Array.from(parts.flatMap(part => Array.from(part)));

const toBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCodePoint(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');

const randomBytes = (length: number) => crypto.getRandomValues(new Uint8Array(length));

const sha256 = async (data: Uint8Array) =>
  new Uint8Array(await crypto.subtle.digest('SHA-256', data as BufferSource));

type TCborValue = number | string | Uint8Array | Map<TCborValue, TCborValue>;

const cborHeader = (major: number, length: number) => {
  if (length < 24) {
    return [(major << 5) | length];
  }
  if (length <= 0xff) {
    return [(major << 5) | 24, length];
  }

  return [(major << 5) | 25, length >> 8, length & 0xff];
};

const encodeCbor = (value: TCborValue): number[] => {
  if (typeof value === 'number') {
    return value >= 0 ? cborHeader(0, value) : cborHeader(1, -1 - value);
  }
  if (typeof value === 'string') {
    const text = Array.from(new TextEncoder().encode(value));

    return [...cborHeader(3, text.length), ...text];
  }
  if (value instanceof Uint8Array) {
    return [...cborHeader(2, value.length), ...value];
  }

  return [
    ...cborHeader(5, value.size),
    ...Array.from(value).flatMap(([key, item]) => encodeCbor(key).concat(encodeCbor(item))),
  ];
};

/** WebCrypto signs as raw r||s, WebAuthn carries ECDSA signatures as ASN.1 DER. */
const rawToDer = (raw: Uint8Array) => {
  const integer = (bytes: Uint8Array) => {
    let start = 0;
    while (start < bytes.length - 1 && bytes[start] === 0) {
      start += 1;
    }
    const trimmed = bytes.slice(start);
    const body = trimmed[0] & 0x80 ? concat([0], trimmed) : trimmed;

    return concat([0x02, body.length], body);
  };
  const body = concat(integer(raw.slice(0, 32)), integer(raw.slice(32)));

  return concat([0x30, body.length], body);
};

export interface ISampleOptions {
  passkeyType: TPasskeyType;
  ceremony: TCeremony;
  flow: TFlow;
}

/**
 * Builds a PublicKeyCredential in its JSON form (as `credential.toJSON()` returns it) with a
 * freshly generated ES256 key. A Get sample is signed with its own key, so it verifies against
 * a key the sample does not carry; each sample stands alone for decoding.
 */
export const buildSample = async ({ passkeyType, ceremony, flow }: ISampleOptions) => {
  const profile = FLOW_PROFILES[flow];
  const { hostname, origin } = globalThis.location;

  const keyPair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
    'sign',
    'verify',
  ]);
  const credentialId = randomBytes(32);

  const flags =
    FLAG_USER_PRESENT |
    FLAG_USER_VERIFIED |
    (passkeyType === 'synced' ? FLAG_BACKUP_ELIGIBLE | FLAG_BACKUP_STATE : 0) |
    (ceremony === 'create' ? FLAG_ATTESTED_CREDENTIAL_DATA : 0);

  const rpIdHash = await sha256(new TextEncoder().encode(hostname));
  const signCount = ceremony === 'create' ? 0 : 1 + (randomBytes(1)[0] % 50);
  const header = concat(
    rpIdHash,
    [flags],
    [(signCount >> 24) & 0xff, (signCount >> 16) & 0xff, (signCount >> 8) & 0xff, signCount & 0xff],
  );

  const clientDataJSON = new TextEncoder().encode(
    JSON.stringify({
      type: ceremony === 'create' ? 'webauthn.create' : 'webauthn.get',
      challenge: toBase64Url(randomBytes(32)),
      origin,
      crossOrigin: false,
    }),
  );

  const common = {
    id: toBase64Url(credentialId),
    rawId: toBase64Url(credentialId),
    type: 'public-key',
    authenticatorAttachment: profile.attachment,
    clientExtensionResults: {},
  };

  if (ceremony === 'create') {
    const jwk = await crypto.subtle.exportKey('jwk', keyPair.publicKey);
    const coseKey = new Map<TCborValue, TCborValue>([
      [1, 2],
      [3, ES256],
      [-1, 1],
      [-2, fromBase64Url(jwk.x ?? '')],
      [-3, fromBase64Url(jwk.y ?? '')],
    ]);
    const authenticatorData = concat(
      header,
      profile.aaguid,
      [credentialId.length >> 8, credentialId.length & 0xff],
      credentialId,
      encodeCbor(coseKey),
    );
    const attestationObject = new Uint8Array(
      encodeCbor(
        new Map<TCborValue, TCborValue>([
          ['fmt', 'none'],
          ['attStmt', new Map()],
          ['authData', authenticatorData],
        ]),
      ),
    );
    const spki = new Uint8Array(await crypto.subtle.exportKey('spki', keyPair.publicKey));

    return {
      ...common,
      response: {
        clientDataJSON: toBase64Url(clientDataJSON),
        attestationObject: toBase64Url(attestationObject),
        authenticatorData: toBase64Url(authenticatorData),
        transports: profile.transports,
        publicKey: toBase64Url(spki),
        publicKeyAlgorithm: ES256,
      },
    };
  }

  const signedData = concat(header, await sha256(clientDataJSON));
  const signature = rawToDer(
    new Uint8Array(
      await crypto.subtle.sign(
        { name: 'ECDSA', hash: 'SHA-256' },
        keyPair.privateKey,
        signedData as BufferSource,
      ),
    ),
  );

  return {
    ...common,
    response: {
      clientDataJSON: toBase64Url(clientDataJSON),
      authenticatorData: toBase64Url(header),
      signature: toBase64Url(signature),
      userHandle: toBase64Url(randomBytes(16)),
    },
  };
};
