import { firebaseConfig } from "./firebase-config.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signInWithRedirect, getRedirectResult, signOut, setPersistence, browserLocalPersistence } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirestore, doc, collection, getDoc, getDocs, setDoc, deleteDoc, onSnapshot, writeBatch } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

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
  const ownerKey = "owlwise:cloud-owner";
  let activeUid = null;
  let unsubscribers = [];
  let suppressSave = false;
  let saveTimer;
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

  async function persist(snapshot, uid = activeUid) {
    if (!uid || suppressSave || !navigator.onLine) {
      if (uid && !navigator.onLine) setStatus("Sem conexão · alterações salvas neste aparelho");
      return false;
    }
    setStatus("Sincronizando…");
    try {
      await setDoc(profileDoc(uid), snapshot.profile);
      const saved = await getDocs(userCollection(uid));
      const wanted = new Map(snapshot.transactions.map((item) => [String(item.id), item]));
      const writes = [];
      saved.forEach((item) => { if (!wanted.has(item.id)) writes.push({ kind: "delete", ref: item.ref }); });
      for (const transaction of snapshot.transactions) {
        const id = String(transaction.id);
        writes.push({ kind: "set", ref: doc(userCollection(uid), id), data: transaction });
      }
      for (let offset = 0; offset < writes.length; offset += 400) {
        const batch = writeBatch(db);
        writes.slice(offset, offset + 400).forEach((write) => {
          if (write.kind === "delete") batch.delete(write.ref);
          else batch.set(write.ref, write.data);
        });
        await batch.commit();
      }
      setStatus("Backup atualizado");
      return true;
    } catch (error) {
      console.error("Falha na sincronização OwlWise", error);
      setStatus("Não foi possível sincronizar · dados continuam neste aparelho");
      return false;
    }
  }

  window.owlwiseCloud = {
    save(snapshot) {
      if (!activeUid || suppressSave) return;
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => persist(snapshot), 700);
    },
  };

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
  buttonOut.addEventListener("click", () => signOut(auth));
  window.addEventListener("online", () => { if (activeUid) window.owlwiseCloud.save(window.owlwiseReadLocal()); });

  getRedirectResult(auth).catch((error) => {
    redirectFailed = true;
    console.error("Falha ao concluir login Google", error);
    setStatus(describeAuthError(error));
  });
  onAuthStateChanged(auth, async (user) => {
    unsubscribers.forEach((unsubscribe) => unsubscribe());
    unsubscribers = [];
    activeUid = user?.uid || null;
    buttonIn.hidden = Boolean(user);
    buttonOut.hidden = !user;
    if (!user) {
      window.owlwiseCloudUser = null;
      if (!redirectFailed) setStatus("Dados salvos neste aparelho");
      return;
    }

    window.owlwiseCloudUser = { uid: user.uid, name: user.displayName || "", photo: user.photoURL || "" };
    buttonOut.title = `Sair de ${user.displayName || user.email || "sua conta Google"}`;
    setStatus(`Conectando ${user.displayName || "sua conta"}…`);
    try {
      const [profileSnapshot, transactionSnapshot] = await Promise.all([
        getDoc(profileDoc(user.uid)), getDocs(userCollection(user.uid)),
      ]);
      const local = window.owlwiseReadLocal();
      const previousOwner = localStorage.getItem(ownerKey);
      const migration = !previousOwner || previousOwner === user.uid ? local : {
        transactions: [],
        profile: { income: 0, categories: ["Alimentação", "Moradia", "Transporte", "Lazer", "Saúde", "Salário", "Outros"], limits: {}, fixedBills: [] },
      };
      const cloudTransactions = transactionSnapshot.docs.map((item) => item.data());
      const transactionsById = new Map(cloudTransactions.map((item) => [String(item.id), item]));
      // A primeira conexão combina os dados locais com os da conta sem duplicar lançamentos.
      migration.transactions.forEach((item) => { if (!transactionsById.has(String(item.id))) transactionsById.set(String(item.id), item); });
      const cloudProfile = profileSnapshot.exists() ? profileSnapshot.data() : migration.profile;
      const merged = { transactions: [...transactionsById.values()], profile: cloudProfile };
      suppressSave = true;
      window.owlwiseApplyCloud(merged);
      suppressSave = false;
      if (await persist(merged, user.uid)) localStorage.setItem(ownerKey, user.uid);

      unsubscribers.push(onSnapshot(profileDoc(user.uid), (snapshot) => {
        if (!snapshot.exists()) return;
        const current = window.owlwiseReadLocal();
        if (JSON.stringify(current.profile) === JSON.stringify(snapshot.data())) return;
        suppressSave = true;
        window.owlwiseApplyCloud({ ...current, profile: snapshot.data() });
        suppressSave = false;
        setStatus("Backup atualizado");
      }));
      unsubscribers.push(onSnapshot(userCollection(user.uid), (snapshot) => {
        const current = window.owlwiseReadLocal();
        const transactions = snapshot.docs.map((item) => item.data()).sort((a, b) => String(a.id).localeCompare(String(b.id)));
        const localTransactions = [...current.transactions].sort((a, b) => String(a.id).localeCompare(String(b.id)));
        if (JSON.stringify(localTransactions) === JSON.stringify(transactions)) return;
        suppressSave = true;
        window.owlwiseApplyCloud({ ...current, transactions });
        suppressSave = false;
        setStatus("Backup atualizado");
      }));
      setStatus("Backup atualizado");
    } catch (error) {
      suppressSave = false;
      console.error("Falha ao carregar dados da nuvem", error);
      setStatus("Falha ao acessar o backup · confira regras e conexão");
    }
  });
}
