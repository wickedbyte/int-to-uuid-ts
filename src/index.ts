import { xxh3 } from "@node-rs/xxhash";

export const ID_MIN = 0n;
export const ID_MAX = 9_223_372_036_854_775_807n;
export const NAMESPACE_MIN = 0;
export const NAMESPACE_MAX = 4_294_967_295;

/**
 * A validated integer identifier with a namespace.
 *
 * Immutable. Validates inputs at construction time.
 */
export class IntegerId {
  readonly id: bigint;
  readonly namespace: number;

  /**
   * @param id - Non-negative integer, max 2^63 - 1
   * @param namespace - Non-negative integer, max 2^32 - 1, defaults to 0
   * @throws {RangeError} if id or namespace is out of bounds
   */
  constructor(id: bigint, namespace: number = 0) {
    if (id < ID_MIN || id > ID_MAX) {
      throw new RangeError(
        `id must be between ${String(ID_MIN)} and ${String(ID_MAX)}, got ${String(id)}`,
      );
    }
    if (!Number.isInteger(namespace) || namespace < NAMESPACE_MIN || namespace > NAMESPACE_MAX) {
      throw new RangeError(
        `namespace must be an integer between ${String(NAMESPACE_MIN)} and ${String(NAMESPACE_MAX)}, got ${String(namespace)}`,
      );
    }
    this.id = id;
    this.namespace = namespace;
    Object.freeze(this);
  }
}

/**
 * Encode an IntegerId into a Version 8 UUID string.
 * @returns Lowercase hyphenated UUID string
 */
export function encode(integerId: IntegerId): string {
  const idBytes = Buffer.alloc(8);
  idBytes.writeBigUInt64BE(integerId.id);
  const nsBytes = Buffer.alloc(4);
  nsBytes.writeUInt32BE(integerId.namespace);

  const seed = computeSeed(idBytes, nsBytes);
  const encodedId = xorBytes(idBytes, hash(Buffer.concat([nsBytes, seed])));
  const encodedNs = xorBytes(nsBytes, hash(seed).subarray(0, 4));

  const uuidBytes = Buffer.concat([
    encodedNs,
    encodedId.subarray(0, 2),
    seed,
    encodedId.subarray(2, 8),
  ]);

  const hex = uuidBytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/**
 * Decode a Version 8 UUID string back into an IntegerId.
 * @param uuid - Hyphenated UUID string (lowercase)
 * @throws {TypeError} if the UUID is not a valid Version 8 UUID
 * @throws {Error} if the UUID checksum does not match
 */
export function decode(uuid: string): IntegerId {
  if (!UUID_REGEX.test(uuid)) {
    throw new TypeError(`Invalid Version 8 UUID: ${uuid}`);
  }

  const uuidBytes = Buffer.from(uuid.replaceAll("-", ""), "hex");

  const seed = uuidBytes.subarray(6, 10);
  const encNs = uuidBytes.subarray(0, 4);
  const encId = Buffer.concat([uuidBytes.subarray(4, 6), uuidBytes.subarray(10, 16)]);

  const nsBytes = xorBytes(encNs, hash(seed).subarray(0, 4));
  const idBytes = xorBytes(encId, hash(Buffer.concat([nsBytes, seed])));

  const checkSeed = computeSeed(idBytes, nsBytes);
  if (!seed.equals(checkSeed)) {
    throw new Error("UUID checksum mismatch: not encoded by this algorithm");
  }

  const id = idBytes.readBigUInt64BE(0);
  const namespace = nsBytes.readUInt32BE(0);

  return new IntegerId(id, namespace);
}

function hash(data: Uint8Array): Buffer {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(xxh3.xxh64(data));
  return buf;
}

function computeSeed(packedId: Uint8Array, packedNs: Uint8Array): Buffer {
  const fullHash = hash(Buffer.concat([packedId, packedNs]));
  let seedInt = fullHash.readUInt32BE(0);
  seedInt = ((seedInt & 0x0fff3fff) | 0x80008000) >>> 0;
  const seed = Buffer.alloc(4);
  seed.writeUInt32BE(seedInt, 0);
  return seed;
}

function xorBytes(a: Uint8Array, b: Uint8Array): Buffer {
  const result = Buffer.alloc(a.length);
  for (let i = 0; i < a.length; i++) {
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    result[i] = a[i]! ^ b[i]!;
  }
  return result;
}
