import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { generateBase32Secret, type TTotpAlgorithm, verifyTotp } from '../utils/totp.ts';

// How the QR code is drawn. Real sites use all of these; a content script can read the pixels of
// the first three only, a tab screenshot reads all four.
const QR_VARIANTS = ['img', 'svg', 'canvas', 'crossOrigin', 'none'] as const;

type TQrVariant = (typeof QR_VARIANTS)[number];

const QR_VARIANT_LABELS: Record<TQrVariant, string> = {
  img: 'data: image',
  svg: 'inline SVG',
  canvas: 'canvas',
  crossOrigin: 'cross-origin image',
  none: 'no QR',
};

const ISSUER = 'Autofill Samples';
const ACCOUNT = 'test@nordpass.com';

const groupKey = (secret: string) => secret.match(/.{1,4}/g)?.join(' ') ?? secret;

// The dev server serves the QR as a PNG (see vite.config.ts). Loading it from the other loopback
// host makes it cross-origin, so the page can show it but a content script can't read its pixels.
const getCrossOriginQrUrl = (otpauthUrl: string) => {
  const otherHost = location.hostname === 'localhost' ? '127.0.0.1' : 'localhost';

  return `${location.protocol}//${otherHost}:${location.port}${import.meta.env.BASE_URL}__qr.png?text=${encodeURIComponent(otpauthUrl)}`;
};

export const TotpSetup = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const qrVariant = (searchParams.get('qr') as TQrVariant | null) ?? 'img';
  const isKeyShown = searchParams.get('key') !== 'hidden';
  const isUnsupported = searchParams.get('params') === 'unsupported';

  const digits = isUnsupported ? 8 : 6;
  const algorithm: TTotpAlgorithm = isUnsupported ? 'SHA-256' : 'SHA-1';
  const period = 30;

  const [secret, setSecret] = useState(generateBase32Secret);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [qrSvg, setQrSvg] = useState('');
  const [code, setCode] = useState('');
  const [result, setResult] = useState<'idle' | 'valid' | 'invalid'>('idle');

  const otpauthUrl =
    `otpauth://totp/${encodeURIComponent(`${ISSUER}:${ACCOUNT}`)}?secret=${secret}&issuer=${encodeURIComponent(ISSUER)}` +
    (isUnsupported ? `&algorithm=SHA256&digits=${digits}&period=${period}` : '');

  useEffect(() => {
    let isCurrent = true;

    QRCode.toDataURL(otpauthUrl, { margin: 2, width: 200 }).then(
      url => isCurrent && setQrDataUrl(url),
    );
    QRCode.toString(otpauthUrl, { type: 'svg', margin: 2, width: 200 }).then(
      svg => isCurrent && setQrSvg(svg),
    );

    return () => {
      isCurrent = false;
    };
  }, [otpauthUrl]);

  const setParam = (name: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);

    if (value === null) {
      next.delete(name);
    } else {
      next.set(name, value);
    }

    setSearchParams(next);
  };

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col gap-4">
      <div className="card bg-base-200 card-body gap-3 p-4" data-np-skip>
        <p className="text-sm font-bold">Sample controls (not part of the page under test)</p>
        <div className="flex flex-wrap gap-1">
          {QR_VARIANTS.map(variant => (
            <button
              key={variant}
              type="button"
              className={`btn btn-xs ${variant === qrVariant ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setParam('qr', variant === 'img' ? null : variant)}
            >
              {QR_VARIANT_LABELS[variant]}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            className={`btn btn-xs ${isKeyShown ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setParam('key', isKeyShown ? 'hidden' : null)}
          >
            {isKeyShown ? 'Setup key shown' : 'Setup key hidden'}
          </button>
          <button
            type="button"
            className={`btn btn-xs ${isUnsupported ? 'btn-warning' : 'btn-ghost'}`}
            onClick={() => setParam('params', isUnsupported ? null : 'unsupported')}
          >
            {isUnsupported ? '8 digits, SHA256' : '6 digits, SHA1 (default)'}
          </button>
          <button
            type="button"
            className="btn btn-xs btn-ghost"
            onClick={() => {
              setSecret(generateBase32Secret());
              setResult('idle');
            }}
          >
            New secret
          </button>
        </div>
      </div>

      <div className="card bg-base-300 shadow-xl card-body items-center text-center">
        <h1 className="card-title text-2xl">Set up two-factor authentication</h1>
        <p className="text-base-content/70">
          Scan this QR code with your authenticator app, then enter the {digits}-digit code it
          shows.
        </p>

        <div className="bg-white p-2 rounded-box size-[216px] flex items-center justify-center">
          {qrVariant === 'img' && qrDataUrl && (
            <img src={qrDataUrl} alt="Authenticator QR code" width={200} height={200} />
          )}
          {qrVariant === 'svg' && (
            // oxlint-disable-next-line react/no-danger -- the SVG comes from the qrcode library, not from input
            <div className="size-[200px]" dangerouslySetInnerHTML={{ __html: qrSvg }} />
          )}
          {qrVariant === 'canvas' && (
            <canvas
              ref={canvas => {
                if (canvas) {
                  QRCode.toCanvas(canvas, otpauthUrl, { margin: 2, width: 200 });
                }
              }}
              width={200}
              height={200}
            />
          )}
          {qrVariant === 'crossOrigin' && (
            <img
              src={getCrossOriginQrUrl(otpauthUrl)}
              alt="Authenticator QR code"
              width={200}
              height={200}
            />
          )}
          {qrVariant === 'none' && (
            <span className="text-sm text-neutral-500">No QR on this variant</span>
          )}
        </div>

        {isKeyShown && (
          <p className="text-sm">
            Can&apos;t scan the code? Enter this setup key in your app instead:
            <br />
            <code className="font-mono text-base tracking-wider">{groupKey(secret)}</code>
          </p>
        )}

        <form
          className="flex flex-col items-center gap-3 w-full max-w-xs mt-2"
          onSubmit={async event => {
            event.preventDefault();
            setResult(
              (await verifyTotp(secret, code, { digits, period, algorithm })) ? 'valid' : 'invalid',
            );
          }}
        >
          <label className="w-full text-left text-sm" htmlFor="totp-setup-code">
            Verification code
          </label>
          <input
            id="totp-setup-code"
            name="otp"
            className="input w-full text-center text-xl tracking-widest"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={digits}
            value={code}
            onChange={event => {
              setCode(event.target.value);
              setResult('idle');
            }}
          />
          <button className="btn btn-primary w-full" type="submit">
            Verify and turn on
          </button>
          {result === 'valid' && <p className="text-success">Two-factor authentication is on.</p>}
          {result === 'invalid' && <p className="text-error">That code is not valid. Try again.</p>}
        </form>
      </div>
    </div>
  );
};
