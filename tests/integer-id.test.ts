import { describe, it, expect } from "vitest";
import { IntegerId, ID_MIN, ID_MAX, NAMESPACE_MIN, NAMESPACE_MAX } from "../src/index.js";

describe("IntegerId", () => {
  it("constructs with valid id and namespace", () => {
    const integerId = new IntegerId(42n, 12);
    expect(integerId.id).toBe(42n);
    expect(integerId.namespace).toBe(12);
  });

  it("defaults namespace to 0", () => {
    const integerId = new IntegerId(42n);
    expect(integerId.namespace).toBe(0);
  });

  it("accepts minimum values", () => {
    const integerId = new IntegerId(ID_MIN, NAMESPACE_MIN);
    expect(integerId.id).toBe(0n);
    expect(integerId.namespace).toBe(0);
  });

  it("accepts maximum values", () => {
    const integerId = new IntegerId(ID_MAX, NAMESPACE_MAX);
    expect(integerId.id).toBe(9_223_372_036_854_775_807n);
    expect(integerId.namespace).toBe(4_294_967_295);
  });

  it("throws RangeError for negative id", () => {
    expect(() => new IntegerId(-1n)).toThrow(RangeError);
  });

  it("throws RangeError for id exceeding maximum", () => {
    expect(() => new IntegerId(ID_MAX + 1n)).toThrow(RangeError);
  });

  it("throws RangeError for negative namespace", () => {
    expect(() => new IntegerId(0n, -1)).toThrow(RangeError);
  });

  it("throws RangeError for namespace exceeding maximum", () => {
    expect(() => new IntegerId(0n, NAMESPACE_MAX + 1)).toThrow(RangeError);
  });

  it("throws RangeError for non-integer namespace", () => {
    expect(() => new IntegerId(0n, 1.5)).toThrow(RangeError);
  });

  it("is immutable (frozen)", () => {
    const integerId = new IntegerId(42n, 12);
    expect(() => {
      (integerId as unknown as Record<string, unknown>).id = 99n;
    }).toThrow(TypeError);
    expect(() => {
      (integerId as unknown as Record<string, unknown>).namespace = 99;
    }).toThrow(TypeError);
  });
});

describe("constants", () => {
  it("exports correct boundary values", () => {
    expect(ID_MIN).toBe(0n);
    expect(ID_MAX).toBe(9_223_372_036_854_775_807n);
    expect(NAMESPACE_MIN).toBe(0);
    expect(NAMESPACE_MAX).toBe(4_294_967_295);
  });
});
