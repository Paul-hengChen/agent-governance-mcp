import { test, describe } from "node:test";

describe("outer", () => {
  describe("inner", () => {
    test("leaf", () => {});
  });
});

test("skipped one", { skip: true }, () => {});

test("todo one", { todo: true }, () => {});

test("failing one", () => {
  throw new Error("deliberate failure");
});

test("parent", async (t) => {
  await t.test("child", () => {});
});
