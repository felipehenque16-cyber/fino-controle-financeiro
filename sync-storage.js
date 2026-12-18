// The confirmed copy and unsent changes are stored separately. Each change
// has its own key so two tabs can save without replacing one another's queue.
window.owlwiseCreateStorage = (storage, legacy, empty) => {
  const prefix = "owlwise:sync:";
  const accountKey = prefix + "account";
  const legacyOwner = storage.getItem("owlwise:cloud-owner") || "";
  const baseKey = (uid) => uid ? prefix + "copy:" + uid : prefix + "guest";
  const queuePrefix = (uid) => prefix + "pending:" + uid + ":";
  const copy = (uid) => JSON.parse(storage.getItem(baseKey(uid)));
  const write = (uid, snapshot) => {
    storage.setItem(baseKey(uid), JSON.stringify(snapshot));
  };
  const apply = (snapshot, change) => {
    const transactions = new Map(snapshot.transactions.map((item) => [String(item.id), item]));
    for (const item of change.added || []) {
      const id = String(item.id);
      if (!change.import || !transactions.has(id)) transactions.set(id, item);
    }
    for (const id of change.removed || []) transactions.delete(String(id));
    return {
      transactions: [...transactions.values()],
      profile: change.import && snapshot.profile.income > 0
        ? snapshot.profile
        : { ...snapshot.profile, ...change.profile },
    };
  };
  const queueKeys = (uid) => Object.keys(storage)
    .filter((key) => key.startsWith(queuePrefix(uid)))
    .sort();
  const pending = (uid) => queueKeys(uid)
    .map((key) => ({
      id: key.slice(queuePrefix(uid).length),
      change: JSON.parse(storage.getItem(key)),
    }))
    .filter(({ change }) => change !== null);
  const read = (uid) => {
    const saved = copy(uid) || (uid === legacyOwner ? legacy : empty);
    const snapshot = { ...saved, profile: { ...empty.profile, ...saved.profile } };
    return uid ? pending(uid).reduce((view, { change }) => apply(view, change), snapshot) : snapshot;
  };
  const enqueue = (uid, id, change) => {
    storage.setItem(queuePrefix(uid) + id, JSON.stringify(change));
  };
  const hasData = (snapshot) => snapshot.transactions.length > 0 || snapshot.profile.income > 0;
  const importCopy = (uid, id, snapshot) => {
    if (hasData(snapshot)) enqueue(uid, id, { import: true, added: snapshot.transactions, profile: snapshot.profile });
  };

  let lastOrder = 0;
  return {
    account: () => storage.getItem(accountKey) ?? legacyOwner,
    select(uid, previousUid) {
      if (uid && uid === legacyOwner && !copy(uid)) {
        const key = prefix + "legacy:" + uid;
        const id = storage.getItem(key) || crypto.randomUUID();
        storage.setItem(key, id);
        importCopy(uid, "0000-" + id, legacy);
      }

      if (uid && !previousUid) {
        const guest = read("");
        if (hasData(guest) && (!guest.transferUid || guest.transferUid === uid)) {
          // Save the import before clearing the guest copy. A retry after a
          // reload uses the same ID, even if the first write reached Firestore.
          const id = guest.transferId || crypto.randomUUID();
          if (!guest.transferId) write("", { ...guest, transferId: id, transferUid: uid });
          importCopy(uid, "0001-" + id, guest);
          write("", empty);
        }
      }
      storage.setItem(accountKey, uid);
    },
    read,
    pending,
    save(uid, change) {
      if (uid) {
        const latest = queueKeys(uid).at(-1);
        const pendingOrder = Number(latest?.slice(queuePrefix(uid).length).split("-")[0]) || 0;
        lastOrder = Math.max(Date.now() * 1000, lastOrder + 1, pendingOrder + 1);
        enqueue(uid, String(lastOrder).padStart(18, "0") + "-" + crypto.randomUUID(), change);
      } else {
        write("", apply(read(""), change));
      }
    },
    confirm(uid, snapshot, entries = []) {
      write(uid, snapshot);
      for (const { id } of entries) storage.removeItem(queuePrefix(uid) + id);
    },
    observes: (key, uid) => key === null || key === baseKey(uid) || (uid && key.startsWith(queuePrefix(uid))),
  };
};
