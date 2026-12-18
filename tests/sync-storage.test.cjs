const assert = require("node:assert/strict");
const { webcrypto } = require("node:crypto");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const test = require("node:test");
const { runInNewContext } = require("node:vm");

const source = readFileSync(join(__dirname, "../sync-storage.js"), "utf8");
const empty = { transactions: [], profile: { income: 0 } };

function browserStorage() {
  return Object.create({
    getItem(key) { return this[key] ?? null; },
    setItem(key, value) { this[key] = value; },
    removeItem(key) { delete this[key]; },
  });
}

function open(storage, legacy = empty) {
  const window = {};
  runInNewContext(source, { window, crypto: webcrypto, JSON, Map });
  return window.owlwiseCreateStorage(storage, legacy, empty);
}

function ids(store, uid) {
  return Array.from(store.read(uid).transactions, ({ id }) => id).sort();
}

test("offline additions and explicit deletions survive reload and fresh cloud data", () => {
  const storage = browserStorage();
  const firstTab = open(storage);
  firstTab.select("account", "");
  firstTab.confirm("account", { transactions: [{ id: 1 }], profile: { income: 1000 } });
  firstTab.save("account", { added: [{ id: "offline" }] });
  firstTab.save("account", { removed: ["1"] });

  const reloaded = open(storage);
  const fromServer = { transactions: [{ id: 1 }, { id: "other-device" }], profile: { income: 1000 } };
  reloaded.confirm("account", fromServer);
  assert.deepEqual(ids(reloaded, "account"), ["offline", "other-device"]);
  assert.equal(reloaded.pending("account").length, 2);
  assert.equal(reloaded.account(), "account");
});

test("confirming a write preserves changes recorded in another tab while it was sending", () => {
  const storage = browserStorage();
  const firstTab = open(storage);
  const secondTab = open(storage);
  firstTab.save("account", { added: [{ id: "first" }] });
  const sent = firstTab.pending("account");
  secondTab.save("account", { removed: ["first"], added: [{ id: "second" }] });

  firstTab.confirm("account", { transactions: [{ id: "first" }], profile: empty.profile }, sent);
  assert.deepEqual(ids(firstTab, "account"), ["second"]);
  assert.equal(secondTab.pending("account").length, 1);
});

test("guest and legacy data are imported once and remain scoped to the account", () => {
  const storage = browserStorage();
  const legacy = { transactions: [{ id: 17 }], profile: { income: 1000 } };
  const store = open(storage, legacy);
  store.select("first-account", "");
  assert.deepEqual(ids(store, "first-account"), [17]);
  const [entry] = store.pending("first-account");
  assert.equal(entry.change.import, true);
  assert.deepEqual(ids(store, ""), []);

  store.select("second-account", "first-account");
  assert.deepEqual(ids(store, "second-account"), []);
  assert.deepEqual(ids(store, "first-account"), [17]);

  const existing = { transactions: [{ id: 17, descricao: "editada na nuvem" }], profile: { income: 2000 } };
  store.confirm("first-account", existing);
  assert.equal(store.read("first-account").transactions[0].descricao, "editada na nuvem");
  assert.equal(store.read("first-account").profile.income, 2000);
  store.confirm("first-account", existing, [entry]);
  store.select("first-account", "second-account");
  assert.equal(store.pending("first-account").length, 0);
});

test("upgrading an already linked browser preserves its legacy local-only records", () => {
  const storage = browserStorage();
  storage.setItem("owlwise:cloud-owner", "owner");
  const legacy = { transactions: [{ id: 42 }], profile: { income: 2000 } };
  const store = open(storage, legacy);
  assert.equal(store.account(), "owner");
  assert.deepEqual(ids(store, "owner"), [42]);
  store.select("owner", "owner");
  assert.equal(store.pending("owner").length, 1);
  assert.deepEqual(ids(store, ""), []);
});

test("legacy imports on separate devices have independent receipts", () => {
  const legacy = { transactions: [{ id: 42 }], profile: { income: 2000 } };
  function upgradedDevice() {
    const storage = browserStorage();
    storage.setItem("owlwise:cloud-owner", "owner");
    const store = open(storage, legacy);
    store.select("owner", "owner");
    return store.pending("owner")[0].id;
  }
  assert.notEqual(upgradedDevice(), upgradedDevice());
});
