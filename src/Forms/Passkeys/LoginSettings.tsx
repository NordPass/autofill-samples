import type { Dispatch, SetStateAction } from 'react';
import type { ILoginSettings } from './types';
import { Hints } from './Hints';
import { Timeout } from './Timeout';
import { UserVerification } from './types';

export const LoginSettings = ({
  loginSettings,
  setLoginSettings,
}: {
  loginSettings: ILoginSettings;
  setLoginSettings: Dispatch<SetStateAction<ILoginSettings>>;
}) => (
  <div className="space-y-2 border-t border-slate-700 pt-4">
    <h2 className="text-lg underline">Login Settings</h2>
    <div className="grid grid-cols-2 gap-2">
      <label className="flex flex-col gap-1 text-sm text-slate-300">
        User Verification
        <select
          value={loginSettings.userVerification}
          onChange={event =>
            setLoginSettings(prev => ({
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

      <Timeout<ILoginSettings> settings={loginSettings} setSettings={setLoginSettings} />
    </div>

    <Hints<ILoginSettings> settings={loginSettings} setSettings={setLoginSettings} />
  </div>
);
