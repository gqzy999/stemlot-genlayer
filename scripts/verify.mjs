import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { abi } from "genlayer-js";
import { reader, rpc } from "../chain.js";
import { installTransport, leader } from "../transport.js";
installTransport();
const get = (p) => JSON.parse(readFileSync(p));
const capture = process.argv.includes("--capture");
const run = get("evidence/run.json"),
  sample = get("sample.json");
const { address } = run;
assert.equal(run.chainId, 61999);
assert.equal(run.rpc, rpc);
assert.equal(Number(await reader.getChainId()), 61999);
const source = readFileSync("contract.py");
assert.equal(
  createHash("sha256").update(source).digest("hex"),
  run.sourceSha256,
);
assert.deepEqual(Buffer.from(await reader.getContractCode(address)), source);
assert.equal(sample.address, address);
console.log("61999 · exact deployed bytes", address, run.sourceSha256);
const used = new Set();
async function receipt(entry, expected) {
  const { hash, sender, method, args } = entry;
  assert(!used.has(hash));
  used.add(hash);
  const tx = await reader.getTransaction({ hash });
  assert.equal(tx.hash.toLowerCase(), hash);
  assert.equal(tx.from_address.toLowerCase(), sender);
  const result = leader(tx);
  const fields = {
    status: tx.statusName,
    consensus: tx.result_name,
    execution: result.execution_result,
  };
  assert.deepEqual(fields, {
    status: "FINALIZED",
    consensus: "MAJORITY_AGREE",
    execution: expected ? "ERROR" : "SUCCESS",
  });
  if (expected)
    assert.equal(
      result.result.payload?.readable ?? result.result.payload,
      expected,
    );
  if (method === "deploy")
    assert.equal(tx.data.contract_address.toLowerCase(), address.toLowerCase());
  else {
    assert.equal(tx.to_address.toLowerCase(), address.toLowerCase());
    const call = abi.calldata.decode(
      Buffer.from(tx.data.calldata.base64, "base64"),
    );
    assert.equal(call.get(""), method);
    const norm = (x) =>
      typeof x === "number"
        ? BigInt(x)
        : typeof x === "string" && /^0x[a-f0-9]{40}$/i.test(x)
          ? x.toLowerCase()
          : x;
    assert.deepEqual(call.get("args").map(norm), args.map(norm));
  }
  console.log(method, hash, ...Object.values(fields), expected || "");
  return fields;
}
const state = async (key) =>
  JSON.parse(
    await reader.readContract({
      address,
      functionName: "inspect_record",
      args: [key],
      transactionHashVariant: "latest-final",
    }),
  );
const senders = {
  deployment: "owner",
  stock: "owner",
  seller: "owner",
  flex: "delegate",
  tamper: "delegate",
  first: "delegate",
  strict: "partner",
  clear: "partner",
  pickup: "delegate",
  duplicate: "delegate",
  complete: "partner",
};
const rejects = {
  seller: "BUYERS_ONLY",
  tamper: "QUOTE_CHANGED",
  duplicate: "NO_RESERVATION",
};
const browserMethods = [
  "list_lot",
  "quote",
  "confirm",
  "quote",
  "confirm",
  "collect",
];
function check(record, browser) {
  assert.equal(record.state, "COMPLETE");
  assert.deepEqual(
    record.orders.map((o) => o.choice),
    browser ? [1, 3] : [1, 0],
  );
  assert.deepEqual(
    record.orders.map((o) => o.cost),
    browser ? [1300, 0] : [3500, 3500],
  );
  assert.deepEqual(record.left, browser ? [3, 0, 1] : [0, 0, 2]);
  assert.deepEqual(
    record.orders.map((o) => o.status),
    browser ? ["COLLECTED", "UNFILLED"] : ["COLLECTED", "COLLECTED"],
  );
}
assert.deepEqual(Object.keys(run.steps), Object.keys(senders));
let previous;
for (const [name, step] of Object.entries(run.steps)) {
  assert(step.verified);
  assert.equal(step.sender, run[senders[name]]);
  const fields = await receipt(step, rejects[name]);
  for (const [k, v] of Object.entries(fields)) assert.equal(step[k], v);
  if (rejects[name]) {
    assert.equal(step.error, rejects[name]);
    assert.deepEqual(step.readback, previous);
  }
  previous = step.readback;
}
const current = await state(run.owner + "/1");
assert.deepEqual(current, previous);
assert.deepEqual(sample.record, current);
check(current, false);
for (const [label, hash] of Object.entries(sample.hashes))
  assert.equal(run.steps[label].hash, hash);
console.log("Script scenario · latest-final", current.state);
if (!process.argv.includes("--script-only")) {
  const file = "evidence/browser.json";
  const browser = get(file);
  assert.equal(browser.chainId, 61999);
  const entries = browser.steps;
  assert.deepEqual(
    entries.map((s) => s.method),
    browserMethods,
  );
  const key = entries[0].sender + "/" + entries[0].args[0];
  for (const entry of entries) {
    assert.equal(entry.key, key);
    if (entry !== entries[0]) assert.equal(entry.args[0], key);
    const fields = await receipt(entry);
    if (capture) entry.receipt = fields;
    else assert.deepEqual(entry.receipt, fields);
  }
  const final = await state(key);
  assert.equal(final.owner, entries[0].sender);
  if (final.client) assert.equal(final.client, entries[1].sender);
  if (final.orders)
    assert.deepEqual(
      final.orders.map((o) => o.buyer),
      [entries[2].sender, entries[4].sender],
    );
  check(final, true);
  if (capture)
    writeFileSync(
      file,
      JSON.stringify({ ...browser, address, final }, null, 2) + "\n",
    );
  else {
    assert.equal(browser.address, address);
    assert.deepEqual(browser.final, final);
  }
  assert.deepEqual(
    Object.values(sample.second.hashes),
    entries.map((s) => s.hash),
  );
  console.log("Browser scenario · latest-final", final.state);
}
