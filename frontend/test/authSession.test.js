import test from "node:test";
import assert from "node:assert/strict";
import { createSingleFlight } from "../src/services/refreshCoordinator.js";

test("parallel 401s share one refresh operation", async () => {
    let refreshCalls = 0;
    let release;
    const refresh = createSingleFlight(() => {
        refreshCalls += 1;
        return new Promise((resolve) => { release = resolve; });
    });

    const first = refresh("old-token");
    const second = refresh("old-token");
    await Promise.resolve();
    assert.equal(refreshCalls, 1);
    release("new-token");
    assert.deepEqual(await Promise.all([first, second]), ["new-token", "new-token"]);
});

test("a later refresh can run after the previous attempt settles", async () => {
    let refreshCalls = 0;
    const refresh = createSingleFlight(async () => `token-${++refreshCalls}`);
    assert.equal(await refresh(), "token-1");
    assert.equal(await refresh(), "token-2");
});
