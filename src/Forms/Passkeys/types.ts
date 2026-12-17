export enum CoseAlgorithm {
  ES256 = -7,
  ES384 = -35,
  ES512 = -36,
  EDDSA = -8,
  RS256 = -257,
  ML_DSA_87 = -50,
  ML_DSA_65 = -49,
  ML_DSA_44 = -48,
}

export const COSE_ALGORITHM_NAMES: Record<CoseAlgorithm, string> = {
  [CoseAlgorithm.ES256]: 'ES256',
  [CoseAlgorithm.ES384]: 'ES384',
  [CoseAlgorithm.ES512]: 'ES512',
  [CoseAlgorithm.EDDSA]: 'EdDSA',
  [CoseAlgorithm.RS256]: 'RS256',
  [CoseAlgorithm.ML_DSA_87]: 'ML-DSA-87',
  [CoseAlgorithm.ML_DSA_65]: 'ML-DSA-65',
  [CoseAlgorithm.ML_DSA_44]: 'ML-DSA-44',
};

/** Algorithms offered as checkboxes, in display order. */
export const COSE_ALGORITHMS: CoseAlgorithm[] = [
  CoseAlgorithm.ES256,
  CoseAlgorithm.ES384,
  CoseAlgorithm.ES512,
  CoseAlgorithm.EDDSA,
  CoseAlgorithm.RS256,
  CoseAlgorithm.ML_DSA_87,
  CoseAlgorithm.ML_DSA_65,
  CoseAlgorithm.ML_DSA_44,
];

export enum UserVerification {
  Required = 'required',
  Preferred = 'preferred',
  Discouraged = 'discouraged',
}

export enum AuthenticatorAttachment {
  Platform = 'platform',
  CrossPlatform = 'cross-platform',
  All = 'all',
}

export enum ResidentKey {
  Required = 'required',
  Preferred = 'preferred',
  Discouraged = 'discouraged',
}

export enum Attestation {
  None = 'none',
  Direct = 'direct',
}

export enum Hint {
  SecurityKey = 'security-key',
  ClientDevice = 'client-device',
  Hybrid = 'hybrid',
}

type ValueOf<T> = T[keyof T];

export const DEFAULT_TIMEOUT = 60000;

export interface IRegistrationSettings {
  userVerification: UserVerification;
  attachment: AuthenticatorAttachment;
  residentKey: ResidentKey;
  attestation: Attestation;
  /** Selected algorithms in the order they were selected, which is their priority. */
  algorithms: CoseAlgorithm[];
  hints: Array<ValueOf<typeof Hint>>;
  timeout: number;
}

export interface ILoginSettings {
  userVerification: UserVerification;
  hints: Array<ValueOf<typeof Hint>>;
  timeout: number;
}

export interface IStoredPublicKey {
  /** COSE algorithm of the key, as the attestation object states it. */
  alg: number;
  jwk: JsonWebKey;
}

export interface IStoredCredential {
  id: string;
  username: string;
  /** Base64url user handle. Missing on passkeys registered before the update signals were added. */
  userId?: string;
  credentialId: string;
  /** Missing on passkeys registered before the signature check was added. */
  publicKey?: IStoredPublicKey;
  algorithm: number | undefined;
  timestamp: number;
  settings: IRegistrationSettings;
}
