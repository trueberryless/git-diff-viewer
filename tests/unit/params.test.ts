import { describe, expect, it } from "vitest";

import {
  getDiffFormValues,
  parseDiffParams,
  parseSinceTimestamp,
} from "../../src/libs/params";

const VALID_QUERY = "repo=withastro/docs&file=src/index.mdx&since=2025-01-31";

function parse(query: string) {
  return parseDiffParams(new URLSearchParams(query));
}

describe("parseDiffParams", () => {
  it("returns the parameters of a valid query", () => {
    expect(parse(VALID_QUERY)).toEqual({
      success: true,
      params: {
        file: "src/index.mdx",
        repo: "withastro/docs",
        sideBySide: undefined,
        since: "2025-01-31",
        sinceTimestamp: "2025-01-31T00:00:00Z",
      },
    });
  });

  it("reads the `sideBySide` parameter", () => {
    expect(parse(`${VALID_QUERY}&sideBySide=true`)).toMatchObject({
      params: { sideBySide: true },
    });
    expect(parse(`${VALID_QUERY}&sideBySide=false`)).toMatchObject({
      params: { sideBySide: false },
    });
    expect(parse(`${VALID_QUERY}&sideBySide=yes`)).toMatchObject({
      params: { sideBySide: undefined },
    });
  });

  it("returns no error for an empty query", () => {
    expect(parse("")).toEqual({
      success: false,
      values: { file: "", repo: "", since: "" },
    });
  });

  it("rejects repositories that are not in the `owner/name` format", () => {
    for (const repo of ["docs", "a/b/c", "../docs", "withastro/..", ""]) {
      expect(parse(`repo=${repo}&file=a&since=2025-01-31`)).toMatchObject({
        success: false,
        error: expect.stringContaining("owner/name"),
      });
    }
  });

  it("requires a file path", () => {
    expect(parse("repo=withastro/docs&since=2025-01-31")).toMatchObject({
      success: false,
      error: "A file path is required.",
    });
  });

  it("rejects an invalid date", () => {
    expect(parse("repo=withastro/docs&file=a&since=soon")).toMatchObject({
      success: false,
      error: expect.stringContaining("YYYY-MM-DD"),
    });
  });
});

describe("getDiffFormValues", () => {
  it("trims values and strips leading slashes from the file path", () => {
    const searchParams = new URLSearchParams({
      file: " //src/index.mdx ",
      repo: " withastro/docs ",
      since: " 2025-01-31 ",
    });

    expect(getDiffFormValues(searchParams)).toEqual({
      file: "src/index.mdx",
      repo: "withastro/docs",
      since: "2025-01-31",
    });
  });
});

describe("parseSinceTimestamp", () => {
  it("normalizes ISO 8601 timestamps to UTC", () => {
    expect(parseSinceTimestamp("2025-01-31T12:30+02:00")).toBe(
      "2025-01-31T10:30:00.000Z"
    );
    expect(parseSinceTimestamp("2025-01-31T12:30:45.5Z")).toBe(
      "2025-01-31T12:30:45.500Z"
    );
  });

  it("rejects impossible dates and incomplete timestamps", () => {
    for (const since of [
      "2025-02-30",
      "2025-13-01",
      "2025-02-30T12:00Z",
      "2025-01-31T25:00Z",
      "2025-01-31T12:00",
    ]) {
      expect(parseSinceTimestamp(since)).toBeUndefined();
    }
  });
});
