import assert from "node:assert/strict";
import { lab } from "./studionet.mjs";
const { owner, delegate, partner, deploy, tx, read } = lab("contract.py");
await deploy();
const key = owner.address + "/1";
let before;
async function step(label, method, args, state, actor = owner, expectedError) {
  before = await tx(
    label,
    method,
    args,
    async () => {
      const record = await read("inspect_record", key);
      if (expectedError) assert.deepEqual(record, before);
      assert.equal(record.state, state);
      return record;
    },
    { actor, expectedError },
  );
}
const flex = "Roses or tulips are equally fine. No lilies.";
const strict = "I can only take roses.";
await step(
  "stock",
  "list_lot",
  [1, "Sunday flower exchange", 4, 4, 2, 875, 2],
  "OPEN",
);
await step("seller", "quote", [key, 4, strict], "OPEN", owner, "BUYERS_ONLY");
await step("flex", "quote", [key, 4, flex], "OPEN", delegate);
assert.equal((await read("quotation", key, delegate.address)).mask, "110");
await step(
  "tamper",
  "confirm",
  [key, 4, "111", flex],
  "OPEN",
  delegate,
  "QUOTE_CHANGED",
);
await step("first", "confirm", [key, 4, "110", flex], "OPEN", delegate);
await step("strict", "quote", [key, 4, strict], "OPEN", partner);
assert.equal((await read("quotation", key, partner.address)).mask, "100");
await step("clear", "confirm", [key, 4, "100", strict], "CLEARED", partner);
assert.deepEqual(
  before.orders.map((o) => o.choice),
  [1, 0],
);
await step("pickup", "collect", [key], "CLEARED", delegate);
await step(
  "duplicate",
  "collect",
  [key],
  "CLEARED",
  delegate,
  "NO_RESERVATION",
);
await step("complete", "collect", [key], "COMPLETE", partner);
