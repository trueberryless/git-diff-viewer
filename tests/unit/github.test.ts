import { afterEach, describe, expect, it, vi } from "vitest";

import { getFileHistory } from "../../src/libs/github";

vi.mock("astro:env/server", () => ({ GITHUB_TOKEN: undefined }));

const PARAMS = {
  file: "file.md",
  repo: "owner/name",
  sideBySide: undefined,
  since: "2025-01-31",
  sinceTimestamp: "2025-01-31T00:00:00Z",
};

function createCommit(sha: string) {
  return {
    author: null,
    commit: { author: null, committer: null, message: sha },
    parents: [],
    sha,
  };
}

function stubGitHub({ base, baseContent, isPrivate = false }: StubOptions) {
  const fetch = vi.fn(async (input: string) => {
    const url = new URL(input);

    if (url.pathname === "/repos/owner/name") {
      return Response.json({ private: isPrivate });
    }

    if (url.hostname === "api.github.com") {
      const isBase = url.searchParams.has("until");
      return Response.json(
        isBase ? base.map(createCommit) : [createCommit("head")]
      );
    }

    if (url.pathname.includes("/head/")) return new Response("new");
    return baseContent === undefined
      ? new Response("", { status: 404 })
      : new Response(baseContent);
  });
  vi.stubGlobal("fetch", fetch);

  return fetch;
}

describe("getFileHistory", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("refuses a private repository before loading anything from it", async () => {
    const fetch = stubGitHub({ base: ["base"], isPrivate: true });

    await expect(getFileHistory(PARAMS)).rejects.toMatchObject({
      message: expect.stringContaining("could not be found"),
      status: 404,
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("reports an earlier version of the file, even an empty one", async () => {
    stubGitHub({ base: ["base"], baseContent: "" });

    await expect(getFileHistory(PARAMS)).resolves.toMatchObject({
      hasBaseVersion: true,
      newContent: "new",
      oldContent: "",
    });
  });

  it("reports no earlier version without a commit before the date", async () => {
    stubGitHub({ base: [] });

    await expect(getFileHistory(PARAMS)).resolves.toMatchObject({
      hasBaseVersion: false,
      oldContent: "",
    });
  });

  it("reports no earlier version if the file was gone at that date", async () => {
    stubGitHub({ base: ["base"] });

    await expect(getFileHistory(PARAMS)).resolves.toMatchObject({
      hasBaseVersion: false,
      oldContent: "",
    });
  });
});

interface StubOptions {
  base: string[];
  baseContent?: string;
  isPrivate?: boolean;
}
