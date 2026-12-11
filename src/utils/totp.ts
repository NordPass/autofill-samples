const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export type TTotpAlgorithm = 'SHA-1' | 'SHA-256';

export const generateBase32Secret = (byteLength = 20) => {
  const bytes = crypto.getRandomValues(new Uint8Array(byteLength));
  let bits = '';

  for (const byte of bytes) {
    bits += byte.toString(2).padStart(8, '0');
  }

  let secret = '';

  for (let index = 0; index + 5 <= bits.length; index += 5) {
    secret += BASE32_ALPHABET[parseInt(bits.slice(index, index + 5), 2)];
  }

  return secret;
};

const base32ToBytes = (secret: string) => {
  let bits = '';

  for (const char of secret.replace(/[\s=]/g, '').toUpperCase()) {
    bits += BASE32_ALPHABET.indexOf(char).toString(2).padStart(5, '0');
  }

  const bytes = new Uint8Array(Math.floor(bits.length / 8));

  for (let index = 0; index < bytes.length; index++) {
    bytes[index] = parseInt(bits.slice(index * 8, index * 8 + 8), 2);
  }

  return bytes;
};

const generateCode = async (
  secret: string,
  counter: number,
  digits: number,
  algorithm: TTotpAlgorithm,
) => {
  const key = await crypto.subtle.importKey(
    'raw',
    base32ToBytes(secret),
    { name: 'HMAC', hash: algorithm },
    false,
    ['sign'],
  );
  const message = new DataView(new ArrayBuffer(8));

  message.setUint32(0, Math.floor(counter / 2 ** 32));
  message.setUint32(4, counter % 2 ** 32);

  const hmac = new Uint8Array(await crypto.subtle.sign('HMAC', key, message.buffer));
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    (hmac[offset + 1] << 16) |
    (hmac[offset + 2] << 8) |
    hmac[offset + 3];

  return (binary % 10 ** digits).toString().padStart(digits, '0');
};

interface IVerifyOptions {
  digits: number;
  period: number;
  algorithm: TTotpAlgorithm;
}

/** Accepts the code for the current period and one period either side, like most sites do. */
export const verifyTotp = async (
  secret: string,
  code: string,
  { digits, period, algorithm }: IVerifyOptions,
) => {
  const counter = Math.floor(Date.now() / 1000 / period);
  const candidates = await Promise.all(
    [counter - 1, counter, counter + 1].map(step => generateCode(secret, step, digits, algorithm)),
  );

  return candidates.includes(code.replace(/\s/g, ''));
};
