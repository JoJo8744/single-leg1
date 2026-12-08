import { describe, it, expect } from "vitest";
import { formatNumber, formatMoney } from "./format";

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

describe("formatMoney", () => {
  it("adds thousands separators below 1,000,000", () => {
    expect(formatMoney(9500)).toBe("$9,500.00");
    expect(formatMoney(999_999.99)).toBe("$999,999.99");
  });

  it("compact form starts at exactly 1,000,000", () => {
    expect(formatMoney(1_000_000)).toBe("$1M");
    expect(formatMoney(2_000_000)).toBe("$2M");
    expect(formatMoney(-1_000_000)).toBe("-$1M");
  });

  it("compact form: up to 2 decimals, trailing zeros dropped", () => {
    expect(formatMoney(1_250_000)).toBe("$1.25M");
    expect(formatMoney(3_400_000)).toBe("$3.4M");
    expect(formatMoney(3_400_000_000)).toBe("$3.4B");
    expect(formatMoney(2e12)).toBe("$2T");
  });

  it("negatives put the minus before the $, also in compact form", () => {
    expect(formatMoney(-9500)).toBe("-$9,500.00");
    expect(formatMoney(-1_250_000)).toBe("-$1.25M");
    expect(formatMoney(-3_400_000_000)).toBe("-$3.4B");
  });

  it("999,999,999 shows as $1B, not $1000M", () => {
    expect(formatMoney(999_999_999)).toBe("$1B");
  });

  it("keeps the old rules: — for null/NaN/Infinity, never -$0.00", () => {
    expect(formatMoney(null)).toBe("—");
    expect(formatMoney(NaN)).toBe("—");
    expect(formatMoney(Infinity)).toBe("—");
    expect(formatMoney(-Infinity)).toBe("—");
    expect(formatMoney(-0.001)).toBe("$0.00");
  });

  it("0 decimals (chart axis ticks) rounds to whole dollars", () => {
    expect(formatMoney(1234.56, 0)).toBe("$1,235");
    expect(formatMoney(-500, 0)).toBe("-$500");
  });
});
