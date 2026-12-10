import { useState } from 'react';
import type { TCeremony, TFlow, TPasskeyType } from './responseDecoder/samples';
import { decodePasskeyResponse } from './responseDecoder/decode';
import { buildSample, CEREMONIES, FLOWS, PASSKEY_TYPES } from './responseDecoder/samples';

export const ResponseDecoder = () => {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [passkeyType, setPasskeyType] = useState<TPasskeyType>('device-bound');
  const [ceremony, setCeremony] = useState<TCeremony>('create');
  const [flow, setFlow] = useState<TFlow>('security-key');

  const decode = (text: string) => {
    try {
      setOutput(JSON.stringify(decodePasskeyResponse(text), null, 2));
      setError(null);
    } catch (decodeError) {
      setOutput(null);
      setError(decodeError instanceof Error ? decodeError.message : String(decodeError));
    }
  };

  const handleDecode = () => decode(input);

  const handleLoadSample = async () => {
    const text = JSON.stringify(await buildSample({ passkeyType, ceremony, flow }), null, 2);
    setInput(text);
    decode(text);
  };

  return (
    <div className="text-white flex items-center justify-center p-6">
      <div className="w-full max-w-xl space-y-6">
        <div className="bg-slate-800 rounded-xl p-5 space-y-4 shadow">
          <h1 className="text-xl font-semibold">WebAuthn Response Decoder</h1>
          <p className="text-sm text-slate-300">
            Paste the JSON of the result of <code>navigator.credentials.create()</code> or{' '}
            <code>navigator.credentials.get()</code>, as returned by <code>toJSON()</code>, with
            binary values as base64url strings. The output of Register and Login on the Passkeys
            page can be pasted as is.
          </p>

          <div className="space-y-2">
            <h2 className="text-lg underline">Load Sample Response</h2>
            <p className="text-xs text-slate-400">
              Generated in your browser with a fresh ES256 key for this page, not captured from a
              real authenticator.
            </p>
            <div className="grid grid-cols-3 gap-2">
              <label className="flex flex-col text-sm">
                Passkey Type
                <select
                  value={passkeyType}
                  onChange={event => setPasskeyType(event.target.value as TPasskeyType)}
                  className="bg-slate-900 border border-slate-700 rounded-lg p-2"
                >
                  {PASSKEY_TYPES.map(({ value, label }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col text-sm">
                Ceremony
                <select
                  value={ceremony}
                  onChange={event => setCeremony(event.target.value as TCeremony)}
                  className="bg-slate-900 border border-slate-700 rounded-lg p-2"
                >
                  {CEREMONIES.map(({ value, label }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col text-sm">
                Flow
                <select
                  value={flow}
                  onChange={event => setFlow(event.target.value as TFlow)}
                  className="bg-slate-900 border border-slate-700 rounded-lg p-2"
                >
                  {FLOWS.map(({ value, label }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <button
              onClick={handleLoadSample}
              className="bg-slate-700 px-4 py-2 rounded-lg text-sm"
            >
              Load Sample
            </button>
          </div>

          <textarea
            aria-label="WebAuthn response JSON"
            className="w-full h-48 bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs font-mono text-white"
            placeholder='{"id": "...", "type": "public-key", "response": {...}}'
            value={input}
            onChange={event => setInput(event.target.value)}
          />

          <div className="flex gap-3">
            <button
              onClick={handleDecode}
              className="bg-white text-black px-4 py-2 rounded-lg text-sm font-medium"
            >
              Decode
            </button>
            <button
              onClick={() => {
                setInput('');
                setOutput(null);
                setError(null);
              }}
              className="bg-slate-700 px-4 py-2 rounded-lg text-sm"
            >
              Clear
            </button>
          </div>
        </div>

        {error ? (
          <div role="alert" className="bg-slate-800 border border-red-600 rounded-xl p-4 shadow">
            <pre className="text-xs whitespace-pre-wrap break-all">❌ {error}</pre>
          </div>
        ) : null}

        {output ? (
          <div className="bg-slate-800 rounded-xl p-4 shadow">
            <pre className="text-xs whitespace-pre-wrap break-all">{output}</pre>
          </div>
        ) : null}
      </div>
    </div>
  );
};
