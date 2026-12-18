import { firebaseConfig } from "./firebase-config.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signInWithRedirect, getRedirectResult, signOut, setPersistence, browserLocalPersistence } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirestore, doc, collection, getDocFromServer, getDocsFromServer, onSnapshot, runTransaction } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const buttonIn = document.getElementById("googleSignIn");
const buttonOut = document.getElementById("googleSignOut");
const status = document.getElementById("cloudStatus");
const isConfigured = firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith("PREENCHER") &&
  firebaseConfig.projectId && !firebaseConfig.projectId.startsWith("PREENCHER") &&
  firebaseConfig.appId && !firebaseConfig.appId.startsWith("PREENCHER");

if (!isConfigured) {
  status.textContent = "Backup na nuvem: configure o Firebase";
  buttonIn.title = "Preencha firebase-config.js e configure o Firebase para ativar o login.";
  buttonIn.addEventListener("click", () => {
    status.textContent = "Abra CONFIGURACAO.md para ativar o login e o backup na nuvem.";
  });
} else {
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);
  await setPersistence(auth, browserLocalPersistence).catch((error) => console.error("Falha ao manter a sessão", error));
  const storage = window.owlwiseStorage;
  let session = null;
  let redirectFailed = false;

  const setStatus = (message) => { status.textContent = message; };
  const describeAuthError = (error) => {
    if (error?.code === "auth/unauthorized-domain") {
      return `Domínio ${window.location.hostname} não autorizado no Firebase.`;
    }
    if (error?.code === "auth/operation-not-allowed") {
      return "Ative o provedor Google em Firebase → Authentication → Sign-in method.";
    }
    if (error?.code === "auth/network-request-failed") {
      return "Falha de rede no login Google. Verifique sua conexão e tente novamente.";
    }
    return `Não foi possível entrar com Google (${error?.code || "erro desconhecido"}).`;
  };
  const beginGoogleRedirect = async () => {
    try {
      await signInWithRedirect(auth, new GoogleAuthProvider());
    } catch (error) {
      console.error("Falha ao iniciar login Google por redirecionamento", error);
      setStatus(describeAuthError(error));
    }
  };
  const userCollection = (uid) => collection(db, "users", uid, "transactions");
  const profileDoc = (uid) => doc(db, "users", uid, "data", "profile");

  const receipts = (uid) => collection(db, "users", uid, "syncReceipts");
  const snapshotData = (profile, transactions) => ({
    profile: profile.data() || {},
    transactions: transactions.docs.map((item) => item.data()),
  });

  async function sendChange(uid, { id, change }) {
    const added = change.added || [];
    // Imports may contain years of data. Each chunk has its own receipt.
    const chunkSize = 350;
    for (let offset = 0; offset < Math.max(1, added.length); offset += chunkSize) {
      const receipt = doc(receipts(uid), id + "-" + offset);
      const profile = offset === 0 ? change.profile : undefined;
      const transactions = added.slice(offset, offset + chunkSize);
      const references = transactions.map((item) => doc(userCollection(uid), String(item.id)));

      await runTransaction(db, async (write) => {
        if ((await write.get(receipt)).exists()) return;

        const existing = change.import ? await Promise.all(references.map((ref) => write.get(ref))) : [];
        const importedProfile = change.import && profile ? await write.get(profileDoc(uid)) : null;
        if (profile && !importedProfile?.exists()) {
          write.set(profileDoc(uid), profile, { mergeFields: Object.keys(profile) });
        }
        transactions.forEach((item, index) => {
          if (!existing[index]?.exists()) write.set(references[index], item);
        });
        for (const transactionId of change.removed || []) {
          write.delete(doc(userCollection(uid), String(transactionId)));
        }
        // Keep retries idempotent even if Firestore commits before the tab
        // closes or the connection drops while acknowledging the write.
        write.set(receipt, { applied: true });
      });
    }
  }

  function updateStatus(current) {
    if (session !== current) return;
    const pending = storage.pending(current.uid).length > 0;
    if (!navigator.onLine) setStatus("Sem conexão · alterações salvas neste aparelho");
    else if (current.error) setStatus("Backup indisponível · dados salvos neste aparelho");
    else if (pending || !current.confirmed) setStatus("Sincronizando…");
    else setStatus("Backup atualizado");
  }

  async function flush(current) {
    while (session === current && navigator.onLine) {
      const pending = storage.pending(current.uid);
      if (!pending.length) return;

      for (const entry of pending) {
        if (session !== current || !navigator.onLine) return;
        await sendChange(current.uid, entry);
      }
      if (session !== current) return;
      // Replace the confirmed copy before removing the journal entries, so
      // a reload at any point can still show and retry the pending changes.
      const [profile, transactions] = await Promise.all([
        getDocFromServer(profileDoc(current.uid)), getDocsFromServer(userCollection(current.uid)),
      ]);
      if (session !== current) return;
      current.profile = profile;
      current.transactions = transactions;
      storage.confirm(current.uid, snapshotData(profile, transactions), pending);
      current.confirmed = true;
      window.owlwiseRefreshLocal();
    }
  }

  function schedule(delay = 0) {
    const current = session;
    if (!current) return;
    updateStatus(current);
    if (current.flushing || !navigator.onLine || !storage.pending(current.uid).length) return;
    clearTimeout(current.timer);
    current.timer = setTimeout(async () => {
      current.flushing = true;
      try {
        if (navigator.locks) await navigator.locks.request("owlwise-sync:" + current.uid, () => flush(current));
        else await flush(current);
        current.error = false;
      } catch (error) {
        console.error("Falha na sincronização OwlWise", error);
        current.error = true;
      } finally {
        current.flushing = false;
        if (session === current) schedule(current.error ? 15000 : 0);
      }
    }, delay);
  }

  window.owlwiseCloud = { schedule };
  window.addEventListener("online", () => schedule());
  window.addEventListener("offline", () => { if (session) updateStatus(session); });
  window.addEventListener("storage", (event) => {
    if (session && storage.observes(event.key, session.uid)) schedule();
  });

  buttonIn.addEventListener("click", async () => {
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (error) {
      if (["auth/popup-blocked", "auth/cancelled-popup-request", "auth/popup-closed-by-user"].includes(error.code)) {
        setStatus("Continuando o login Google nesta página…");
        await beginGoogleRedirect();
      } else {
        console.error("Falha no login Google", error);
        setStatus(describeAuthError(error));
      }
    }
  });
  buttonOut.addEventListener("click", () => {
    signOut(auth).catch((error) => {
      console.error("Falha ao sair do OwlWise", error);
      setStatus("Não foi possível sair da conta");
    });
  });

  getRedirectResult(auth).catch((error) => {
    redirectFailed = true;
    console.error("Falha ao concluir login Google", error);
    setStatus(describeAuthError(error));
  });

  onAuthStateChanged(auth, (user) => {
    if (session) {
      clearTimeout(session.timer);
      session.unsubscribe.forEach((unsubscribe) => unsubscribe());
    }
    session = null;
    buttonIn.hidden = Boolean(user);
    buttonOut.hidden = !user;

    try {
      window.owlwiseSelectAccount(user?.uid || "");
    } catch (error) {
      console.error("Falha ao abrir dados locais do OwlWise", error);
      setStatus("Não foi possível abrir a cópia local do backup");
      return;
    }

    if (!user) {
      if (!redirectFailed) setStatus("Dados salvos neste aparelho");
      return;
    }

    buttonOut.title = `Sair de ${user.displayName || user.email || "sua conta Google"}`;
    const current = { uid: user.uid, unsubscribe: [], confirmed: false, error: false };
    session = current;
    function refresh() {
      if (session !== current || !current.profile || !current.transactions) return;
      try {
        storage.confirm(user.uid, snapshotData(current.profile, current.transactions));
        current.confirmed = true;
        window.owlwiseRefreshLocal();
      } catch (error) {
        fail(error);
      }
      updateStatus(current);
    }
    function fail(error) {
      if (session !== current) return;
      console.error("Falha ao acessar o backup OwlWise", error);
      current.error = true;
      updateStatus(current);
    }

    const options = { includeMetadataChanges: true };
    current.unsubscribe.push(onSnapshot(profileDoc(user.uid), options, (snapshot) => {
      if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return;
      current.profile = snapshot;
      refresh();
    }, fail));
    current.unsubscribe.push(onSnapshot(userCollection(user.uid), options, (snapshot) => {
      if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return;
      current.transactions = snapshot;
      refresh();
    }, fail));
    schedule();
  });
}
