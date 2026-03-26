import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect } from "vitest";
import { xxh3 } from "@node-rs/xxhash";
import { IntegerId, encode, decode } from "../src/index.js";

// Parse test vectors with BigInt-safe id handling (JSON.parse loses precision for id > 2^53)
const raw = readFileSync(resolve(__dirname, "test-vectors.json"), "utf-8");
// eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
const testVectors: { id: string; namespace: number; uuid: string }[] = JSON.parse(
  raw.replace(/"id":\s*(\d+)/g, '"id": "$1"'),
);

describe("XXH3 reference value", () => {
  it("produces the correct hash for 'hello, world'", () => {
    const hash = xxh3.xxh64(Buffer.from("hello, world"));
    expect(hash).toBe(0x302c_d5fb_a73d_006cn);
  });

  it("serializes to correct big-endian bytes", () => {
    const buf = Buffer.alloc(8);
    buf.writeBigUInt64BE(xxh3.xxh64(Buffer.from("hello, world")));
    expect(buf.toString("hex")).toBe("302cd5fba73d006c");
  });
});

describe("encode", () => {
  it.each(testVectors)(
    "encodes id=$id namespace=$namespace to $uuid",
    ({ id, namespace, uuid }) => {
      const integerId = new IntegerId(BigInt(id), namespace);
      expect(encode(integerId)).toBe(uuid);
    },
  );
});

describe("decode", () => {
  it.each(testVectors)(
    "decodes $uuid to id=$id namespace=$namespace",
    ({ id, namespace, uuid }) => {
      const result = decode(uuid);
      expect(result.id).toBe(BigInt(id));
      expect(result.namespace).toBe(namespace);
    },
  );
});

describe("roundtrip", () => {
  it.each(testVectors)("roundtrips id=$id namespace=$namespace", ({ id, namespace }) => {
    const original = new IntegerId(BigInt(id), namespace);
    const uuid = encode(original);
    const decoded = decode(uuid);
    expect(decoded.id).toBe(original.id);
    expect(decoded.namespace).toBe(original.namespace);
  });
});

describe("decode error cases", () => {
  it("throws TypeError for non-Version-8 UUID", () => {
    expect(() => decode("550e8400-e29b-41d4-a716-446655440000")).toThrow(TypeError);
  });

  it("throws TypeError for uppercase UUID", () => {
    expect(() => decode("5FEC6701-FC03-8499-8F91-4168936D858F")).toThrow(TypeError);
  });

  it("throws TypeError for invalid format", () => {
    expect(() => decode("not-a-uuid")).toThrow(TypeError);
  });

  it("throws Error for valid V8 UUID with bad checksum", () => {
    expect(() => decode("00000000-0000-8000-8000-000000000000")).toThrow(Error);
  });
});
