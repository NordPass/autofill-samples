import { useEffect, useState } from 'react';

type TStatus = 'supported' | 'unsupported' | 'unknown';

type TClientCapabilities = Record<string, boolean>;

interface IFeature {
  label: string;
  /** Key reported by PublicKeyCredential.getClientCapabilities(). */
  key: string;
  /** Used when getClientCapabilities() is missing or does not report the key. */
  fallback?: () => Promise<boolean | undefined>;
  inDevelopment?: boolean;
}

/** The static members the WebAuthn spec adds to PublicKeyCredential, not all in the DOM lib yet. */
interface IPublicKeyCredentialStatics {
  getClientCapabilities?: () => Promise<TClientCapabilities>;
  isUserVerifyingPlatformAuthenticatorAvailable?: () => Promise<boolean>;
  isConditionalMediationAvailable?: () => Promise<boolean>;
  parseCreationOptionsFromJSON?: unknown;
  parseRequestOptionsFromJSON?: unknown;
}

const getStatics = (): IPublicKeyCredentialStatics | undefined =>
  globalThis.PublicKeyCredential as unknown as IPublicKeyCredentialStatics | undefined;

const hasFunction = (value: unknown) => typeof value === 'function';

const FEATURES: IFeature[] = [
  { label: 'Passkey Platform Authenticator', key: 'passkeyPlatformAuthenticator' },
  {
    label: 'User Verifying Platform Authenticator',
    key: 'userVerifyingPlatformAuthenticator',
    fallback: async () => getStatics()?.isUserVerifyingPlatformAuthenticatorAvailable?.(),
  },
  { label: 'Cross-Device Authentication (hybrid transports)', key: 'hybridTransport' },
  {
    label: 'Get Client Capabilities',
    key: 'getClientCapabilities',
    fallback: async () => hasFunction(getStatics()?.getClientCapabilities),
  },
  {
    label: 'Conditional Get (Autofill UI)',
    key: 'conditionalGet',
    fallback: async () => getStatics()?.isConditionalMediationAvailable?.(),
  },
  { label: 'Conditional Create (Passkey Upgrades)', key: 'conditionalCreate' },
  { label: 'Immediate Get', key: 'immediateGet', inDevelopment: true },
  { label: 'Related Origin Requests', key: 'relatedOrigins' },
  {
    label: 'toJSON() Method',
    key: 'toJSON',
    fallback: async () =>
      globalThis.PublicKeyCredential
        ? hasFunction((globalThis.PublicKeyCredential.prototype as { toJSON?: unknown }).toJSON)
        : false,
  },
  {
    label: 'Parse JSON Request Options',
    key: 'parseRequestOptionsFromJSON',
    fallback: async () => hasFunction(getStatics()?.parseRequestOptionsFromJSON),
  },
  {
    label: 'Parse JSON Creation Options',
    key: 'parseCreationOptionsFromJSON',
    fallback: async () => hasFunction(getStatics()?.parseCreationOptionsFromJSON),
  },
  { label: 'RP Signals: All Accepted Credentials', key: 'signalAllAcceptedCredentials' },
  { label: 'RP Signals: Current User Details', key: 'signalCurrentUserDetails' },
  { label: 'RP Signals: Unknown Credential', key: 'signalUnknownCredential' },
];

const EXTENSIONS: IFeature[] = [
  {
    label: 'Credential Manager Trust Group Key (cmtgKey)',
    key: 'extension:cmtgKey',
    inDevelopment: true,
  },
  { label: 'Credential Properties (credProps)', key: 'extension:credProps' },
  { label: 'Large Blob Storage', key: 'extension:largeBlob' },
  { label: 'Pseudo-Random Function (PRF)', key: 'extension:prf' },
  { label: 'Secure Payment Confirmation (SPC)', key: 'extension:payment' },
  { label: 'FIDO AppID', key: 'extension:appid' },
  { label: 'FIDO AppID Exclusion Extension', key: 'extension:appidExclude' },
  { label: 'FIDO2 Credential Blob (credBlob)', key: 'extension:credBlob' },
  { label: 'FIDO2 Get Credential Blob', key: 'extension:getCredBlob' },
  {
    label: 'FIDO2 Credential Protection Policy (credProtect)',
    key: 'extension:credentialProtectionPolicy',
  },
  {
    label: 'FIDO2 Enforce Credential Protection Policy',
    key: 'extension:enforceCredentialProtectionPolicy',
  },
  { label: 'FIDO2 HMAC Secret', key: 'extension:hmacCreateSecret' },
  { label: 'FIDO2 Minimum PIN Length (minPinLength)', key: 'extension:minPinLength' },
];

const toStatus = (value: boolean | undefined): TStatus => {
  if (value === undefined) {
    return 'unknown';
  }

  return value ? 'supported' : 'unsupported';
};

const detect = async (
  features: IFeature[],
  capabilities: TClientCapabilities | undefined,
): Promise<Record<string, TStatus>> => {
  const entries = await Promise.all(
    features.map(async ({ key, fallback }) => {
      const reported = capabilities?.[key];
      if (reported !== undefined) {
        return [key, toStatus(reported)] as const;
      }

      try {
        return [key, toStatus(await fallback?.())] as const;
      } catch {
        return [key, 'unknown' as const] as const;
      }
    }),
  );

  return Object.fromEntries(entries);
};

const STATUS_VIEW: Record<TStatus, { icon: string; label: string; className: string }> = {
  supported: { icon: '✅', label: 'Supported', className: 'text-green-400' },
  unsupported: { icon: '❌', label: 'Not supported', className: 'text-red-400' },
  unknown: { icon: '❔', label: 'Unknown', className: 'text-slate-400' },
};

const FeatureList = ({
  features,
  statuses,
}: {
  features: IFeature[];
  statuses: Record<string, TStatus>;
}) => (
  <ul className="space-y-1">
    {features.map(({ label, key, inDevelopment }) => {
      const { icon, label: statusLabel, className } = STATUS_VIEW[statuses[key] ?? 'unknown'];

      return (
        <li
          key={key}
          className="flex items-center justify-between gap-2 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1"
        >
          <span>
            {label}
            {inDevelopment ? <span title="In development, may change"> *</span> : null}
          </span>
          <span className={className}>
            {icon} {statusLabel}
          </span>
        </li>
      );
    })}
  </ul>
);

export const FeatureDetection = () => {
  const [isWebAuthnSupported] = useState(() => Boolean(globalThis.PublicKeyCredential));
  const [clientCapabilitiesSource, setClientCapabilitiesSource] = useState('Detecting...');
  const [statuses, setStatuses] = useState<Record<string, TStatus>>({});

  useEffect(() => {
    let isCancelled = false;

    const run = async () => {
      let capabilities: TClientCapabilities | undefined;
      try {
        capabilities = await getStatics()?.getClientCapabilities?.();
      } catch {
        capabilities = undefined;
      }

      const detected = await detect([...FEATURES, ...EXTENSIONS], capabilities);

      if (!isCancelled) {
        setStatuses(detected);
        setClientCapabilitiesSource(
          capabilities
            ? 'Reported by PublicKeyCredential.getClientCapabilities()'
            : 'getClientCapabilities() is not available, using individual checks (extensions stay unknown)',
        );
      }
    };

    run();

    return () => {
      isCancelled = true;
    };
  }, []);

  return (
    <div className="text-white flex items-center justify-center p-6">
      <div className="w-full max-w-xl space-y-6">
        <div className="bg-slate-800 rounded-xl p-5 space-y-4 shadow">
          <h1 className="text-xl font-semibold">WebAuthn Feature Detection</h1>
          <p className={isWebAuthnSupported ? 'text-green-400' : 'text-red-400'}>
            {isWebAuthnSupported
              ? 'WebAuthn is supported in this browser'
              : 'WebAuthn is not supported in this browser'}
          </p>
          <p className="text-xs text-slate-400">{clientCapabilitiesSource}</p>

          <h2 className="text-lg underline">Capabilities</h2>
          <FeatureList features={FEATURES} statuses={statuses} />

          <h2 className="text-lg underline">Extensions</h2>
          <FeatureList features={EXTENSIONS} statuses={statuses} />

          <p className="text-xs text-slate-400">
            * In development, may change. Results describe this browser and its authenticators, not
            the NordPass extension.
          </p>
        </div>
      </div>
    </div>
  );
};
