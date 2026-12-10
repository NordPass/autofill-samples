export interface ICborResult {
  value: unknown;
  /** Index of the first byte after the decoded item. */
  offset: number;
}

const MAX_DEPTH = 32;

const readLength = (bytes: Uint8Array, offset: number, info: number): [number, number] => {
  if (info < 24) {
    return [info, offset];
  }

  const size = { 24: 1, 25: 2, 26: 4, 27: 8 }[info as 24 | 25 | 26 | 27];
  if (!size || offset + size > bytes.length) {
    throw new Error('Unsupported or truncated CBOR length');
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset + offset, size);
  let length: number;
  if (size === 1) {
    length = view.getUint8(0);
  } else if (size === 2) {
    length = view.getUint16(0);
  } else if (size === 4) {
    length = view.getUint32(0);
  } else {
    const big = view.getBigUint64(0);
    if (big > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new Error('CBOR length is too large');
    }
    length = Number(big);
  }

  return [length, offset + size];
};

const readHalfFloat = (view: DataView) => {
  const half = view.getUint16(0);
  const exponent = (half >> 10) & 0x1f;
  const fraction = half & 0x3ff;
  const sign = half & 0x8000 ? -1 : 1;

  if (exponent === 0) {
    return sign * 2 ** -14 * (fraction / 1024);
  }
  if (exponent === 31) {
    return fraction ? Number.NaN : sign * Infinity;
  }

  return sign * 2 ** (exponent - 15) * (1 + fraction / 1024);
};

/** Decodes one definite-length CBOR item. Maps come back as `Map`, byte strings as `Uint8Array`. */
export const decodeCbor = (bytes: Uint8Array, start = 0, depth = 0): ICborResult => {
  if (depth > MAX_DEPTH) {
    throw new Error('CBOR is nested too deeply');
  }
  if (start >= bytes.length) {
    throw new Error('Unexpected end of CBOR data');
  }

  const initial = bytes[start];
  const major = initial >> 5;
  const info = initial & 0x1f;
  let offset = start + 1;

  if (major === 7) {
    if (info === 20 || info === 21) {
      return { value: info === 21, offset };
    }
    if (info === 22 || info === 23) {
      return { value: info === 22 ? null : undefined, offset };
    }
    if (info === 25 || info === 26 || info === 27) {
      const size = { 25: 2, 26: 4, 27: 8 }[info];
      if (offset + size > bytes.length) {
        throw new Error('Truncated CBOR float');
      }
      const view = new DataView(bytes.buffer, bytes.byteOffset + offset, size);
      let value: number;
      if (size === 2) {
        value = readHalfFloat(view);
      } else if (size === 4) {
        value = view.getFloat32(0);
      } else {
        value = view.getFloat64(0);
      }

      return { value, offset: offset + size };
    }
    throw new Error(`Unsupported CBOR simple value ${info}`);
  }

  if (info === 31) {
    throw new Error('Indefinite-length CBOR is not supported');
  }

  let length: number;
  [length, offset] = readLength(bytes, offset, info);

  switch (major) {
    case 0:
      return { value: length, offset };
    case 1:
      return { value: -1 - length, offset };
    case 2:
    case 3: {
      if (offset + length > bytes.length) {
        throw new Error('Truncated CBOR string');
      }
      const slice = bytes.slice(offset, offset + length);

      return {
        value: major === 2 ? slice : new TextDecoder().decode(slice),
        offset: offset + length,
      };
    }
    case 4: {
      const items: unknown[] = [];
      for (let i = 0; i < length; i += 1) {
        const item = decodeCbor(bytes, offset, depth + 1);
        items.push(item.value);
        offset = item.offset;
      }

      return { value: items, offset };
    }
    case 5: {
      const map = new Map<unknown, unknown>();
      for (let i = 0; i < length; i += 1) {
        const key = decodeCbor(bytes, offset, depth + 1);
        const item = decodeCbor(bytes, key.offset, depth + 1);
        map.set(key.value, item.value);
        offset = item.offset;
      }

      return { value: map, offset };
    }
    default:
      // Major type 6 is a tag. The tag number is not needed, so decode the item it wraps.
      return decodeCbor(bytes, offset, depth + 1);
  }
};
