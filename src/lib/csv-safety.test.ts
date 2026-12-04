import { describe, expect, it } from "vitest";
import { escapeCsvCell } from "./csv-safety";

describe("escapeCsvCell", () => {
  it("neutralizes spreadsheet formulas after leading whitespace", () => {
    expect(escapeCsvCell("  =1+1")).toBe('"\'  =1+1"');
  });

  it("quotes delimiters and doubles embedded quotes", () => {
    expect(escapeCsvCell('a,b "c"')).toBe('"a,b ""c"""');
  });

  it("keeps numeric values valid and quoted", () => {
    expect(escapeCsvCell(10)).toBe('"10"');
  });
});