import assert from "node:assert/strict";
import { test } from "node:test";
import { setImmediate } from "node:timers/promises";
import { waitForBatch } from "./batch.ts";

for (const failure of ["rejection", "synchronous throw"]) {
  test(`upload ${failure} waits for siblings and preserves the first error`, async () => {
    const first = new Error("upload failed");
    let rejectSibling: (reason: Error) => void = () => assert.fail("upload did not start");
    const sibling = new Promise<void>((_, reject) => { rejectSibling = reject; });
    const started: string[] = [];
    let cleaned = false;
    const batch = waitForBatch(["slow", "failed", "last"], (key) => {
      started.push(key);
      if (key === "slow") return sibling;
      if (key === "last") return Promise.resolve();
      if (failure === "synchronous throw") throw first;
      return Promise.reject(first);
    }).finally(() => { cleaned = true; });
    const rejected = assert.rejects(batch, (error) => error === first);

    // Let all rejection handlers run while the first upload is still pending.
    await setImmediate();
    assert.deepEqual(started, ["slow", "failed", "last"]);
    assert.equal(cleaned, false);
    rejectSibling(new Error("later failure"));
    await rejected;
    assert.equal(cleaned, true);
  });
}
