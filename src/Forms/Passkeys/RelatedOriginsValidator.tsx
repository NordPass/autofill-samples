import type { IValidationResult } from './relatedOrigins/validate';
import { useState } from 'react';
import { RELATED_ORIGINS_SAMPLES } from './relatedOrigins/samples';
import { MAX_LABELS, validateRelatedOrigins } from './relatedOrigins/validate';

export const RelatedOriginsValidator = () => {
  const [rpId, setRpId] = useState('');
  const [callingOrigin, setCallingOrigin] = useState('');
  const [document, setDocument] = useState('{\n  "origins": []\n}');
  const [prettifyError, setPrettifyError] = useState<string | null>(null);
  const [isSamplesOpen, setIsSamplesOpen] = useState(false);
  const [result, setResult] = useState<IValidationResult | null>(null);

  const handlePrettify = () => {
    try {
      setDocument(JSON.stringify(JSON.parse(document), null, 2));
      setPrettifyError(null);
    } catch {
      setPrettifyError('The document is not valid JSON, so it cannot be formatted.');
    }
  };

  const handleValidate = () => setResult(validateRelatedOrigins({ rpId, callingOrigin, document }));

  return (
    <div className="text-white flex items-center justify-center p-6">
      <div className="w-full max-w-xl space-y-6">
        <div className="bg-slate-800 rounded-xl p-5 space-y-4 shadow">
          <h1 className="text-xl font-semibold">WebAuthn Related Origin Requests Validator</h1>
          <p className="text-sm text-slate-300">
            Checks whether a calling origin may use an RP ID through the{' '}
            <code>/.well-known/webauthn</code> document.{' '}
            <a
              className="underline"
              href="https://passkeys.dev/docs/advanced/related-origins/"
              target="_blank"
              rel="noreferrer"
            >
              Learn more
            </a>
          </p>

          <div className="space-y-2">
            <button
              onClick={() => setIsSamplesOpen(open => !open)}
              aria-expanded={isSamplesOpen}
              className="bg-slate-700 px-4 py-2 rounded-lg text-sm"
            >
              Load Example Data
            </button>
            {isSamplesOpen ? (
              <ul className="space-y-1">
                {RELATED_ORIGINS_SAMPLES.map(sample => (
                  <li key={sample.title}>
                    <button
                      onClick={() => {
                        setRpId(sample.rpId);
                        setCallingOrigin(sample.callingOrigin);
                        setDocument(sample.document);
                        setPrettifyError(null);
                        setResult(validateRelatedOrigins(sample));
                        setIsSamplesOpen(false);
                      }}
                      className="w-full text-left bg-slate-900 border border-slate-700 rounded-lg px-3 py-1 text-sm"
                    >
                      {sample.isValid ? '🟢' : '🔴'} {sample.title}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <label className="flex flex-col text-sm">
            RP ID
            <input
              className="bg-slate-900 border border-slate-700 rounded-lg p-2 text-white"
              placeholder="example.com"
              value={rpId}
              onChange={event => setRpId(event.target.value)}
            />
          </label>

          <label className="flex flex-col text-sm">
            Calling Origin
            <input
              className="bg-slate-900 border border-slate-700 rounded-lg p-2 text-white"
              placeholder="https://myexample.org"
              value={callingOrigin}
              onChange={event => setCallingOrigin(event.target.value)}
            />
          </label>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="well-known-document">Well-Known JSON Document</label>
              <button onClick={handlePrettify} className="bg-slate-700 px-2 py-1 rounded text-xs">
                Prettify JSON
              </button>
            </div>
            <p className="text-xs text-slate-400">
              This emulates a JSON document hosted at https://{rpId.trim() || 'example.com'}
              /.well-known/webauthn
            </p>
            <textarea
              id="well-known-document"
              className="w-full h-64 bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs font-mono text-white"
              value={document}
              onChange={event => setDocument(event.target.value)}
            />
            {prettifyError ? <p className="text-xs text-red-400">{prettifyError}</p> : null}
          </div>

          <button
            onClick={handleValidate}
            className="bg-white text-black px-4 py-2 rounded-lg text-sm font-medium"
          >
            Validate
          </button>
        </div>

        {result ? (
          <div className="bg-slate-800 rounded-xl p-4 shadow space-y-3">
            <h2 className="text-lg underline">Results</h2>
            <p
              role="status"
              className={`font-semibold ${result.isValid ? 'text-green-400' : 'text-red-400'}`}
            >
              {result.headline}
            </p>
            {result.validLabelCount === undefined ? null : (
              <ul className="text-sm text-slate-300">
                <li>
                  Valid Label Count: {result.validLabelCount} (browsers read at most {MAX_LABELS})
                </li>
                <li>Total Label Count: {result.totalLabelCount}</li>
              </ul>
            )}
            <h3 className="text-sm font-semibold">Detail Log</h3>
            <pre className="text-xs whitespace-pre-wrap break-all">{result.log.join('\n')}</pre>
          </div>
        ) : null}
      </div>
    </div>
  );
};
