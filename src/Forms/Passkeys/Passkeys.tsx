import { useEffect, useState } from 'react';
import { useLocation, useNavigationType, useSearchParams } from 'react-router-dom';
import { LoginSettings } from './LoginSettings';
import { RegistrationSettings } from './RegistrationSettings';
import { readSettings, toSearchParams } from './settingsParams';
import { StoredCredentials } from './StoredCredentials';
import { login, register } from './utils';

export const Passkeys = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [username, setUsername] = useState('');
  const [output, setOutput] = useState('Waiting...');
  const [credentialsRefresh, setCredentialsRefresh] = useState(0);

  const [registrationSettings, setRegistrationSettings] = useState(
    () => readSettings(searchParams).registration,
  );
  const [loginSettings, setLoginSettings] = useState(() => readSettings(searchParams).login);

  // The page itself only ever replaces the address. Any other navigation is an address the user
  // typed, pasted or went back to, so its settings take over the ones on the page.
  const location = useLocation();
  const navigationType = useNavigationType();
  const [seenLocation, setSeenLocation] = useState(location);
  if (location !== seenLocation) {
    setSeenLocation(location);
    if (navigationType !== 'REPLACE') {
      const settings = readSettings(searchParams);
      setRegistrationSettings(settings.registration);
      setLoginSettings(settings.login);
    }
  }

  // Mirrors the settings into the address, so the address of the page is always a link to them.
  const address = toSearchParams(registrationSettings, loginSettings).toString();
  useEffect(() => {
    if (address !== searchParams.toString()) {
      setSearchParams(address, { replace: true });
    }
  }, [address, searchParams, setSearchParams]);

  const handleRegister = async () => {
    await register(setOutput, registrationSettings, username);
    setCredentialsRefresh(prev => prev + 1);
  };

  const handleLogin = async () => {
    await login(setOutput, loginSettings, username);
    setCredentialsRefresh(prev => prev + 1);
  };

  return (
    <div className="text-white flex items-center justify-center p-6">
      <div className="w-full max-w-xl space-y-6">
        <div className="bg-slate-800 rounded-xl p-5 space-y-4 shadow">
          <h1 className="text-xl font-semibold">WebAuthn Passkey Tester</h1>

          <label className="flex flex-col gap-1 text-sm text-slate-300">
            Username
            <input
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-base text-white"
              placeholder="Enter username"
              value={username}
              onChange={e => setUsername(e.target.value)}
            />
            <span className="text-xs text-slate-400">
              Needed to register. Leave it empty to sign in without a username: the authenticator
              then offers every discoverable passkey it holds for this site.
            </span>
          </label>

          <RegistrationSettings
            registrationSettings={registrationSettings}
            setRegistrationSettings={setRegistrationSettings}
          />

          <LoginSettings loginSettings={loginSettings} setLoginSettings={setLoginSettings} />

          <p className="border-t border-slate-700 pt-4 text-xs text-slate-400">
            The settings are kept in the address of this page. Copy the address to share them.
          </p>

          <div className="flex gap-3">
            <button
              onClick={handleRegister}
              className="bg-white text-black px-4 py-2 rounded-lg text-sm font-medium"
            >
              Register
            </button>

            <button onClick={handleLogin} className="bg-slate-700 px-4 py-2 rounded-lg text-sm">
              Login
            </button>
          </div>
        </div>

        <div className="bg-slate-800 rounded-xl p-4 space-y-2 shadow">
          <h2 className="text-lg font-semibold underline">Output</h2>
          <pre aria-live="polite" className="text-xs whitespace-pre-wrap break-all">
            {output}
          </pre>
        </div>

        <div className="bg-slate-800 rounded-xl p-4 shadow">
          <StoredCredentials key={credentialsRefresh} setOutput={setOutput} />
        </div>
      </div>
    </div>
  );
};
