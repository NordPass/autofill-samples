import type { Dispatch, SetStateAction } from 'react';
import type { IRegistrationSettings } from './types';
import { Hints } from './Hints';
import { Algorithms } from './registrationSettings/Algorithms';
import { Timeout } from './Timeout';
import { Attestation, AuthenticatorAttachment, ResidentKey, UserVerification } from './types';

export const RegistrationSettings = ({
  registrationSettings,
  setRegistrationSettings,
}: {
  registrationSettings: IRegistrationSettings;
  setRegistrationSettings: Dispatch<SetStateAction<IRegistrationSettings>>;
}) => (
  <div className="space-y-2 border-t border-slate-700 pt-4">
    <h2 className="text-lg underline">Registration Settings</h2>

    <div className="grid grid-cols-2 gap-2">
      <label className="flex flex-col gap-1 text-sm text-slate-300">
        User Verification
        <select
          value={registrationSettings.userVerification}
          onChange={event =>
            setRegistrationSettings(prev => ({
              ...prev,
              userVerification: event.target.value as UserVerification,
            }))
          }
          className="bg-slate-900 border border-slate-700 rounded-lg p-2 text-base text-white"
        >
          <option value={UserVerification.Required}>Required</option>
          <option value={UserVerification.Preferred}>Preferred</option>
          <option value={UserVerification.Discouraged}>Discouraged</option>
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm text-slate-300">
        Attachment
        <select
          value={registrationSettings.attachment}
          onChange={event =>
            setRegistrationSettings(prev => ({
              ...prev,
              attachment: event.target.value as AuthenticatorAttachment,
            }))
          }
          className="bg-slate-900 border border-slate-700 rounded-lg p-2 text-base text-white"
        >
          <option value={AuthenticatorAttachment.All}>All supported</option>
          <option value={AuthenticatorAttachment.CrossPlatform}>Cross-Platform</option>
          <option value={AuthenticatorAttachment.Platform}>Platform</option>
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm text-slate-300">
        Discoverable Credential
        <select
          value={registrationSettings.residentKey}
          onChange={event =>
            setRegistrationSettings(prev => ({
              ...prev,
              residentKey: event.target.value as ResidentKey,
            }))
          }
          className="bg-slate-900 border border-slate-700 rounded-lg p-2 text-base text-white"
        >
          <option value={ResidentKey.Discouraged}>Discouraged</option>
          <option value={ResidentKey.Preferred}>Preferred</option>
          <option value={ResidentKey.Required}>Required</option>
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm text-slate-300">
        Attestation
        <select
          value={registrationSettings.attestation}
          onChange={event =>
            setRegistrationSettings(prev => ({
              ...prev,
              attestation: event.target.value as Attestation,
            }))
          }
          className="bg-slate-900 border border-slate-700 rounded-lg p-2 text-base text-white"
        >
          <option value={Attestation.None}>None</option>
          <option value={Attestation.Direct}>Direct</option>
        </select>
      </label>

      <Timeout<IRegistrationSettings>
        settings={registrationSettings}
        setSettings={setRegistrationSettings}
      />
    </div>

    <Algorithms
      registrationSettings={registrationSettings}
      setRegistrationSettings={setRegistrationSettings}
    />

    <Hints<IRegistrationSettings>
      settings={registrationSettings}
      setSettings={setRegistrationSettings}
    />
  </div>
);
