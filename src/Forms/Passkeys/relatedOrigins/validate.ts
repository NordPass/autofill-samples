import { parse } from 'tldts';

/** Browsers look at no more than this many distinct registrable labels in the document. */
export const MAX_LABELS = 5;

export interface IValidationResult {
  isValid: boolean;
  headline: string;
  /** Missing when the input was rejected before the document could be processed. */
  validLabelCount?: number;
  totalLabelCount?: number;
  log: string[];
}

export interface IValidationInput {
  rpId: string;
  callingOrigin: string;
  document: string;
}

const reject = (headline: string, log: string[]): IValidationResult => ({
  isValid: false,
  headline,
  log,
});

const getOrigin = (value: string) => {
  try {
    const { origin } = new URL(value);

    return origin === 'null' ? undefined : origin;
  } catch {
    return undefined;
  }
};

/** The label is the registrable domain without its public suffix: example.co.uk gives "example". */
const getLabel = (hostname: string) => parse(hostname).domainWithoutSuffix || undefined;

const isStandardMatch = (hostname: string, rpId: string) =>
  hostname === rpId || hostname.endsWith(`.${rpId}`);

/**
 * Checks whether `callingOrigin` may use `rpId` according to the Related Origin Requests
 * algorithm in the WebAuthn spec: the origin matches the RP ID the usual way, or it is listed in
 * the JSON document at https://<rpId>/.well-known/webauthn within the first five distinct labels.
 */
export const validateRelatedOrigins = ({
  rpId: rawRpId,
  callingOrigin: rawCallingOrigin,
  document,
}: IValidationInput): IValidationResult => {
  const rpId = rawRpId.trim().toLowerCase();
  const log: string[] = [];

  if (!rpId) {
    return reject('INVALID: RP ID is missing', ['Enter the RP ID, for example example.com.']);
  }
  if (/[/:\s]/.test(rpId)) {
    return reject('INVALID: RP ID must be a domain', [
      `'${rpId}' is not a domain. Use only the host name, without a scheme, port or path.`,
    ]);
  }

  const callingOrigin = getOrigin(rawCallingOrigin.trim());
  if (!callingOrigin) {
    return reject('INVALID: Calling origin is not a valid origin', [
      `'${rawCallingOrigin.trim()}' is not an origin. Use a full origin such as https://example.org.`,
    ]);
  }

  const callingHostname = new URL(callingOrigin).hostname;
  log.push(`Calling origin: ${callingOrigin}`);
  log.push(`Checking standard WebAuthn match: Hostname='${callingHostname}' vs RP ID='${rpId}'`);

  if (isStandardMatch(callingHostname, rpId)) {
    log.push('Standard match succeeded, related origins are not needed for this origin.');

    return { isValid: true, headline: 'VALID: Standard RP ID match', log };
  }

  log.push(
    `Standard match failed: '${callingHostname}' does not end with '.${rpId}' and is not equal.`,
  );

  let origins: unknown;
  try {
    origins = (JSON.parse(document) as { origins?: unknown } | null)?.origins;
  } catch {
    return reject('INVALID: Document is not valid JSON', [
      ...log,
      'The document could not be parsed.',
    ]);
  }
  if (!Array.isArray(origins)) {
    return reject('INVALID: Document has no "origins" array', [
      ...log,
      'The document must be a JSON object with an "origins" array of origin strings.',
    ]);
  }

  const seenLabels = new Set<string>();
  const skippedLabels = new Set<string>();
  let isMatched = false;
  let isMatchSkipped = false;

  origins.forEach(entry => {
    if (typeof entry !== 'string') {
      log.push(`Ignoring ${JSON.stringify(entry)}: not a string.`);

      return;
    }

    const origin = getOrigin(entry);
    if (!origin) {
      log.push(`Ignoring '${entry}': not a valid origin.`);

      return;
    }

    const { hostname } = new URL(origin);
    const label = getLabel(hostname);
    if (!label) {
      log.push(`Ignoring '${entry}': Hostname='${hostname}' has no registrable label.`);

      return;
    }

    const isNewLabel = !seenLabels.has(label) && !skippedLabels.has(label);
    if (isNewLabel && seenLabels.size >= MAX_LABELS) {
      skippedLabels.add(label);
    } else if (isNewLabel) {
      seenLabels.add(label);
    }

    const isSkipped = skippedLabels.has(label);
    log.push(
      `Processing origin '${origin}': Hostname='${hostname}', Parsed Label='${label}' ` +
        `(${isSkipped ? 'skipped, label limit reached' : `valid labels: ${seenLabels.size}`})`,
    );

    if (origin === callingOrigin) {
      if (isSkipped) {
        isMatchSkipped = true;
      } else {
        isMatched = true;
      }
    }
  });

  const validLabelCount = seenLabels.size;
  const totalLabelCount = seenLabels.size + skippedLabels.size;
  log.push(
    '--- Analysis ---',
    `Total unique labels found: ${totalLabelCount}`,
    `Valid labels (max ${MAX_LABELS}): ${validLabelCount}`,
  );

  if (isMatched) {
    log.push(`SUCCESS: Origin ${callingOrigin} matches a valid label.`);

    return { isValid: true, headline: 'VALID', validLabelCount, totalLabelCount, log };
  }

  if (isMatchSkipped) {
    log.push(
      `FAILURE: Origin ${callingOrigin} found, but its label was skipped (limit ${MAX_LABELS} distinct labels).`,
    );

    return {
      isValid: false,
      headline: 'INVALID: Label Limit Exceeded',
      validLabelCount,
      totalLabelCount,
      log,
    };
  }

  log.push(`FAILURE: Origin ${callingOrigin} not found in valid set.`);

  return {
    isValid: false,
    headline: 'INVALID: Origin Not Found',
    validLabelCount,
    totalLabelCount,
    log,
  };
};
