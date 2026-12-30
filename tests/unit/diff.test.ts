import { afterEach, describe, expect, it, vi } from "vitest";

import { createFilePatch, getAddedText } from "../../src/libs/diff";

const OLD_CONTENT = "a\nb\nc\n";
const NEW_CONTENT = "d\ne\nf\n";

function stubSlowClock() {
  let time = 0;
  vi.spyOn(Date, "now").mockImplementation(() => (time += 60_000));
}

describe("createFilePatch", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns a unified diff", () => {
    expect(createFilePatch("file.md", OLD_CONTENT, NEW_CONTENT)).toContain(
      "-a\n-b\n-c\n+d\n+e\n+f\n"
    );
  });

  it("gives up if the diff takes too long", () => {
    stubSlowClock();

    expect(
      createFilePatch("file.md", OLD_CONTENT, NEW_CONTENT)
    ).toBeUndefined();
  });
});

describe("getAddedText", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns the added lines", () => {
    expect(getAddedText("a\n", "a\nb\n")).toBe("b");
  });

  it("returns nothing if the diff takes too long", () => {
    stubSlowClock();

    expect(getAddedText(OLD_CONTENT, NEW_CONTENT)).toBe("");
  });
});
