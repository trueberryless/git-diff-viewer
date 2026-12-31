import { describe, expect, it } from "vitest";

import {
  getFileUrl,
  getRawFileUrl,
  parseGitHubFileUrl,
} from "../../src/libs/url";

describe("getFileUrl", () => {
  it("encodes each segment of the file path", () => {
    expect(getFileUrl("owner/name", "main", "a dir/#1.md")).toBe(
      "https://github.com/owner/name/blob/main/a%20dir/%231.md"
    );
    expect(getRawFileUrl("owner/name", "main", "a dir/#1.md")).toBe(
      "https://raw.githubusercontent.com/owner/name/main/a%20dir/%231.md"
    );
  });
});

describe("parseGitHubFileUrl", () => {
  it("returns the repository and file of a file URL", () => {
    for (const route of ["blob", "commits", "edit", "raw"]) {
      expect(
        parseGitHubFileUrl(
          ` https://github.com/owner/name/${route}/main/a%20dir/file.md `
        )
      ).toEqual({ file: "a dir/file.md", repo: "owner/name" });
    }
  });

  it("returns the date of the `since` parameter", () => {
    expect(
      parseGitHubFileUrl(
        "https://www.github.com/owner/name/commits/main/file.md?since=2025-01-31T00:00:00Z"
      )
    ).toEqual({ file: "file.md", repo: "owner/name", since: "2025-01-31" });
  });

  it("returns only the repository if the URL points to no file", () => {
    for (const path of ["", "/tree/main/src", "/blob/main", "/blob/main/%E0"]) {
      expect(
        parseGitHubFileUrl(`https://github.com/owner/name${path}`)
      ).toEqual({ repo: "owner/name" });
    }
  });

  it("ignores values that are not GitHub repository URLs", () => {
    for (const value of [
      "owner/name",
      "https://github.com/owner",
      "https://gitlab.com/owner/name/blob/main/file.md",
    ]) {
      expect(parseGitHubFileUrl(value)).toBeUndefined();
    }
  });
});
