import type { Dispatch, SetStateAction } from 'react';
import type { ILoginSettings, IRegistrationSettings } from './types';
import { Hint } from './types';

export const Hints = <T extends ILoginSettings | IRegistrationSettings>({
  settings,
  setSettings,
}: {
  settings: T;
  setSettings: Dispatch<SetStateAction<T>>;
}) => {
  const toggleHint = (hint: Hint) => {
    setSettings(prevSettings => {
      const hints = prevSettings.hints.includes(hint)
        ? prevSettings.hints.filter(h => h !== hint)
        : [...prevSettings.hints, hint];

      return { ...prevSettings, hints };
    });
  };

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm text-slate-300">Hints</legend>
      <div className="grid grid-cols-3 gap-2 text-sm">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={settings.hints.includes(Hint.SecurityKey)}
            onChange={() => toggleHint(Hint.SecurityKey)}
          />
          Security Key
        </label>

        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={settings.hints.includes(Hint.ClientDevice)}
            onChange={() => toggleHint(Hint.ClientDevice)}
          />
          Client Device
        </label>

        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={settings.hints.includes(Hint.Hybrid)}
            onChange={() => toggleHint(Hint.Hybrid)}
          />
          Hybrid
        </label>
      </div>
      <div className="text-sm">
        <span className="text-slate-400">Order (most to least preferred): </span>
        <code>{`[${settings.hints.join(', ')}]`}</code>
      </div>
    </fieldset>
  );
};
