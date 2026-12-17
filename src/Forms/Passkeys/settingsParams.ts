import type { ILoginSettings, IRegistrationSettings } from './types';
import {
  Attestation,
  AuthenticatorAttachment,
  COSE_ALGORITHMS,
  CoseAlgorithm,
  DEFAULT_TIMEOUT,
  Hint,
  ResidentKey,
  UserVerification,
} from './types';

const DEFAULT_REGISTRATION_SETTINGS: IRegistrationSettings = {
  userVerification: UserVerification.Preferred,
  attachment: AuthenticatorAttachment.All,
  residentKey: ResidentKey.Preferred,
  attestation: Attestation.None,
  algorithms: [CoseAlgorithm.ES256],
  hints: [],
  timeout: DEFAULT_TIMEOUT,
};

const DEFAULT_LOGIN_SETTINGS: ILoginSettings = {
  userVerification: UserVerification.Preferred,
  hints: [],
  timeout: DEFAULT_TIMEOUT,
};

// The address can be typed by hand or come from someone else, so a value that is not on the
// allowed list falls back to the default instead of reaching the WebAuthn call.
const pick = <T extends string>(allowed: T[], value: string | null, fallback: T) =>
  allowed.find(item => item === value) ?? fallback;

const pickList = <T extends string | number>(allowed: T[], value: string | null, fallback: T[]) =>
  value === null
    ? fallback
    : [
        ...new Set(
          value
            .split(',')
            .map(item => allowed.find(candidate => String(candidate) === item))
            .filter(item => item !== undefined),
        ),
      ];

const pickTimeout = (value: string | null, fallback: number) => {
  const timeout = Number(value);

  return value && Number.isSafeInteger(timeout) && timeout >= 0 ? timeout : fallback;
};

export const readSettings = (
  params: URLSearchParams,
): { registration: IRegistrationSettings; login: ILoginSettings } => ({
  registration: {
    userVerification: pick(
      Object.values(UserVerification),
      params.get('userVerification'),
      DEFAULT_REGISTRATION_SETTINGS.userVerification,
    ),
    attachment: pick(
      Object.values(AuthenticatorAttachment),
      params.get('attachment'),
      DEFAULT_REGISTRATION_SETTINGS.attachment,
    ),
    residentKey: pick(
      Object.values(ResidentKey),
      params.get('residentKey'),
      DEFAULT_REGISTRATION_SETTINGS.residentKey,
    ),
    attestation: pick(
      Object.values(Attestation),
      params.get('attestation'),
      DEFAULT_REGISTRATION_SETTINGS.attestation,
    ),
    algorithms: pickList(
      COSE_ALGORITHMS,
      params.get('algorithms'),
      DEFAULT_REGISTRATION_SETTINGS.algorithms,
    ),
    hints: pickList(Object.values(Hint), params.get('hints'), DEFAULT_REGISTRATION_SETTINGS.hints),
    timeout: pickTimeout(params.get('timeout'), DEFAULT_REGISTRATION_SETTINGS.timeout),
  },
  login: {
    userVerification: pick(
      Object.values(UserVerification),
      params.get('loginUserVerification'),
      DEFAULT_LOGIN_SETTINGS.userVerification,
    ),
    hints: pickList(Object.values(Hint), params.get('loginHints'), DEFAULT_LOGIN_SETTINGS.hints),
    timeout: pickTimeout(params.get('loginTimeout'), DEFAULT_LOGIN_SETTINGS.timeout),
  },
});

export const toSearchParams = (registration: IRegistrationSettings, login: ILoginSettings) =>
  new URLSearchParams({
    userVerification: registration.userVerification,
    attachment: registration.attachment,
    residentKey: registration.residentKey,
    attestation: registration.attestation,
    algorithms: registration.algorithms.join(','),
    hints: registration.hints.join(','),
    timeout: String(registration.timeout),
    loginUserVerification: login.userVerification,
    loginHints: login.hints.join(','),
    loginTimeout: String(login.timeout),
  });
