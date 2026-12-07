import { describe, it, expect } from "vitest";
import { formatNumber } from "./format";

describe("formatNumber", () => {
  it("rounds to 2 and 4 decimals", () => {
    expect(formatNumber(3.591131, 2)).toBe("3.59");
    expect(formatNumber(0.532449, 4)).toBe("0.5324");
  });

  it("a tiny negative that rounds to zero shows 0.00, not -0.00", () => {
    expect(formatNumber(-0.0001, 2)).toBe("0.00");
    expect(formatNumber(-0.00001, 4)).toBe("0.0000");
  });

  it("negative zero shows 0.00", () => {
    expect(formatNumber(-0, 2)).toBe("0.00");
  });

  it("a negative that rounds away from zero keeps its minus sign", () => {
    expect(formatNumber(-0.006, 2)).toBe("-0.01");
  });

  it("NaN, Infinity, -Infinity and null show as —", () => {
    expect(formatNumber(NaN, 2)).toBe("—");
    expect(formatNumber(Infinity, 2)).toBe("—");
    expect(formatNumber(-Infinity, 2)).toBe("—");
    expect(formatNumber(null, 2)).toBe("—");
  });

  it("the minus sign goes before the $ prefix", () => {
    expect(formatNumber(359.1131, 2, "$")).toBe("$359.11");
    expect(formatNumber(-359.1131, 2, "$")).toBe("-$359.11");
    expect(formatNumber(-0.001, 2, "$")).toBe("$0.00");
  });
});
