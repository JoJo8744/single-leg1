import { describe, it, expect } from "vitest";
import { parseNumber, validateInputs, toMathUnits, type RawInputs } from "./validate";

// Spec defaults, as the user would type them.
const defaults: RawInputs = {
  spot: "100",
  strike: "100",
  iv: "30",
  days: "30",
  rate: "4",
  quantity: "1",
  premium: "",
};

// Helper: the error message for one field (undefined if the field is fine).
function errorFor(changes: Partial<RawInputs>, field: keyof RawInputs, type: "call" | "put" = "call") {
  const result = validateInputs({ ...defaults, ...changes }, type);
  return result.ok ? undefined : result.errors[field];
}

describe("parseNumber (strict)", () => {
  it("accepts plain numbers and trims spaces", () => {
    expect(parseNumber("156.13")).toBe(156.13);
    expect(parseNumber("  42 ")).toBe(42);
  });

  it("accepts a comma as the decimal separator", () => {
    expect(parseNumber("3,5")).toBe(3.5);
  });

  it("reads '1,250' as 1.25 (comma is always decimal, no thousands separators)", () => {
    expect(parseNumber("1,250")).toBe(1.25);
  });

  it("rejects more than one comma, or a comma and a dot together", () => {
    expect(parseNumber("1,2,3")).toBeNull();
    expect(parseNumber("1,250.50")).toBeNull();
  });

  it("rejects text, Infinity, numbers too big to be finite, and hex", () => {
    expect(parseNumber("3abc")).toBeNull();
    expect(parseNumber("abc")).toBeNull();
    expect(parseNumber("Infinity")).toBeNull();
    expect(parseNumber("1e400")).toBeNull();
    expect(parseNumber("0x10")).toBeNull();
  });
});

describe("validateInputs", () => {
  it("the spec defaults are valid, premium empty means null", () => {
    const result = validateInputs(defaults, "call");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.values).toEqual({ spot: 100, strike: 100, iv: 30, days: 30, rate: 4, quantity: 1, premium: null });
    }
  });

  it("every field except premium is required", () => {
    for (const field of ["spot", "strike", "iv", "days", "rate", "quantity"] as const) {
      expect(errorFor({ [field]: "  " }, field)).toBe("Required");
    }
    expect(errorFor({ premium: "" }, "premium")).toBeUndefined();
  });

  it("text in a field gives a 'not a number' message", () => {
    expect(errorFor({ spot: "3abc" }, "spot")).toMatch(/Enter a number/);
  });

  it("spot and strike: above 0, at most 1,000,000", () => {
    expect(errorFor({ spot: "0" }, "spot")).toBe("Spot must be between 0 and 1,000,000");
    expect(errorFor({ strike: "-5" }, "strike")).toBe("Strike must be between 0 and 1,000,000");
    expect(errorFor({ spot: "0.01" }, "spot")).toBeUndefined();
    expect(errorFor({ spot: "1000000" }, "spot")).toBeUndefined();
    expect(errorFor({ strike: "1000000" }, "strike")).toBeUndefined();
    expect(errorFor({ spot: "1000000.01" }, "spot")).toBe("Spot must be between 0 and 1,000,000");
    expect(errorFor({ strike: "1000001" }, "strike")).toBe("Strike must be between 0 and 1,000,000");
  });

  it("IV: 1 and 500 are OK, 0.99 and 500.01 are not", () => {
    expect(errorFor({ iv: "1" }, "iv")).toBeUndefined();
    expect(errorFor({ iv: "500" }, "iv")).toBeUndefined();
    expect(errorFor({ iv: "0.99" }, "iv")).toBeDefined();
    expect(errorFor({ iv: "500.01" }, "iv")).toBeDefined();
  });

  it("rate: 0 and 20 are OK, -0.1 and 20.1 are not", () => {
    expect(errorFor({ rate: "0" }, "rate")).toBeUndefined();
    expect(errorFor({ rate: "20" }, "rate")).toBeUndefined();
    expect(errorFor({ rate: "-0.1" }, "rate")).toBeDefined();
    expect(errorFor({ rate: "20.1" }, "rate")).toBeDefined();
  });

  it("days: 0 and decimals like 3,27 are OK, negative is not", () => {
    expect(errorFor({ days: "0" }, "days")).toBeUndefined();
    expect(errorFor({ days: "3,27" }, "days")).toBeUndefined();
    expect(errorFor({ days: "-1" }, "days")).toBeDefined();
  });

  it("quantity: whole number from 1 to 10,000", () => {
    const msg = "Quantity must be a whole number from 1 to 10,000";
    expect(errorFor({ quantity: "2" }, "quantity")).toBeUndefined();
    expect(errorFor({ quantity: "10000" }, "quantity")).toBeUndefined();
    expect(errorFor({ quantity: "10001" }, "quantity")).toBe(msg);
    expect(errorFor({ quantity: "1.5" }, "quantity")).toBe(msg);
    expect(errorFor({ quantity: "0" }, "quantity")).toBe(msg);
    expect(errorFor({ quantity: "-1" }, "quantity")).toBe(msg);
  });

  it("premium: empty or greater than 0", () => {
    expect(errorFor({ premium: "5" }, "premium")).toBeUndefined();
    expect(errorFor({ premium: "0" }, "premium")).toBeDefined();
    expect(errorFor({ premium: "abc" }, "premium")).toBeDefined();
  });

  it("several bad fields each get their own message", () => {
    const result = validateInputs({ ...defaults, spot: "", iv: "0", quantity: "1.5" }, "call");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(["iv", "quantity", "spot"]);
  });
});

describe("premium warnings (don't block)", () => {
  it("call: warns when premium >= spot", () => {
    const result = validateInputs({ ...defaults, premium: "100" }, "call");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.warnings.premium).toBeDefined();
  });

  it("put: warns when premium >= strike", () => {
    const result = validateInputs({ ...defaults, premium: "100" }, "put");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.warnings.premium).toBeDefined();
  });

  it("no warning for a normal premium", () => {
    const result = validateInputs({ ...defaults, premium: "3,50" }, "put");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.warnings.premium).toBeUndefined();
  });
});

describe("toMathUnits", () => {
  it("divides IV and rate by 100 and days by 365", () => {
    const result = validateInputs({ ...defaults, iv: "55,5", days: "36.5", rate: "4.5" }, "call");
    expect(result.ok).toBe(true);
    if (result.ok) {
      const m = toMathUnits(result.values);
      expect(m.sigma).toBeCloseTo(0.555, 12);
      expect(m.T).toBeCloseTo(0.1, 12);
      expect(m.r).toBeCloseTo(0.045, 12);
    }
  });
});
