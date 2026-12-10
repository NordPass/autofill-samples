import type { IValidationInput } from './validate';

export interface IRelatedOriginsSample extends IValidationInput {
  title: string;
  isValid: boolean;
}

/** Six distinct labels, so the sixth ("acmeextra") falls outside the limit of five. */
const DOCUMENT = JSON.stringify(
  {
    origins: [
      'https://acme.ca',
      'https://acme.com.mx',
      'https://acme.co.uk',
      'https://acme.de',
      'https://acme.es',
      'https://acme-store.com',
      'https://acmeshop.com',
      'https://acmemail.org',
      'https://acmecloud.dev',
      'https://acmecloud.net',
      'https://acmeextra.com',
      'https://acme.dev',
    ],
  },
  null,
  2,
);

const RP_ID = 'acme.com';

export const RELATED_ORIGINS_SAMPLES: IRelatedOriginsSample[] = [
  {
    title: 'Valid Combo',
    isValid: true,
    rpId: RP_ID,
    callingOrigin: 'https://acmeshop.com',
    document: DOCUMENT,
  },
  {
    title: 'Valid Combo (multi-part suffix)',
    isValid: true,
    rpId: RP_ID,
    callingOrigin: 'https://acme.com.mx',
    document: DOCUMENT,
  },
  {
    title: 'Invalid Combo (too many labels)',
    isValid: false,
    rpId: RP_ID,
    callingOrigin: 'https://acmeextra.com',
    document: DOCUMENT,
  },
  {
    title: 'Invalid Combo (origin missing)',
    isValid: false,
    rpId: RP_ID,
    callingOrigin: 'https://acme-blog.com',
    document: DOCUMENT,
  },
];
