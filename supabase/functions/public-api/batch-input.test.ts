import { readBatchIdentifiers } from "./batch-input.ts";
import { describe, expect, it } from "vitest";

describe("readBatchIdentifiers", () => {
  it("resolves identifiers and handles to the same batch input", () => {
  const identifiers = readBatchIdentifiers({ identifiers: ["alice", "bob"] });
  const handles = readBatchIdentifiers({ handles: ["alice", "bob"] });
    expect(identifiers).toEqual(handles);
  });
});