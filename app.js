// app.js
import { onAuthStateChange, signIn, signOut, signUp, getSession } from "./auth.js";
import { ensureProfileRow, getMacroTargets, saveMacroTargets } from "./db.js";

const $ = (sel) => document.querySelector(sel);

function setStatus(msg, type = "info") {
  const el = $("#status");
  el.textContent = msg ?? "";
  el.dataset.type = type;
}

function show(view) {
  $("#authView").classList.toggle("hidden", view !== "auth");
  $("#appView").classList.toggle("hidden", view !== "app");
}

async function loadTargetsIntoForm() {
  const data = await getMacroTargets();
  $("#kcal").value = data?.kcal ?? "";
  $("#protein_g").value = data?.protein_g ?? "";
  $("#fat_g").value = data?.fat_g ?? "";
  $("#carbs_g").value = data?.carbs_g ?? "";
}

async function initAuthedUI() {
  await ensureProfileRow();
  await loadTargetsIntoForm();
  show("app");
  setStatus("");
}

async function init() {
  // register sw
  if ("serviceWorker" in navigator) {
    try {
      await navigator.serviceWorker.register("./sw.js");
    } catch {
      // nic, app i tak działa
    }
  }

  // listeners
  $("#btnSignIn").addEventListener("click", async () => {
    try {
      setStatus("Loguję…");
      const email = $("#email").value.trim();
      const pass = $("#password").value;
      await signIn(email, pass);
      setStatus("");
    } catch (e) {
      setStatus(e.message ?? String(e), "error");
    }
  });

  $("#btnSignUp").addEventListener("click", async () => {
    try {
      setStatus("Zakładam konto…");
      const email = $("#email").value.trim();
      const pass = $("#password").value;
      await signUp(email, pass);
      setStatus("Sprawdź maila (czasem) i zaloguj się.", "info");
    } catch (e) {
      setStatus(e.message ?? String(e), "error");
    }
  });

  $("#btnSignOut").addEventListener("click", async () => {
    try {
      await signOut();
    } catch (e) {
      setStatus(e.message ?? String(e), "error");
    }
  });

  $("#btnSaveTargets").addEventListener("click", async () => {
    try {
      setStatus("Zapisuję…");
      await saveMacroTargets({
        kcal: $("#kcal").value,
        protein_g: $("#protein_g").value,
        fat_g: $("#fat_g").value,
        carbs_g: $("#carbs_g").value,
      });
      setStatus("Zapisano ✅", "ok");
    } catch (e) {
      setStatus(e.message ?? String(e), "error");
    }
  });

  // auth state
  onAuthStateChange(async (session) => {
    if (session) {
      try {
        await initAuthedUI();
      } catch (e) {
        show("auth");
        setStatus(e.message ?? String(e), "error");
      }
    } else {
      show("auth");
      setStatus("");
    }
  });

  // initial session
  const session = await getSession();
  if (session) await initAuthedUI();
  else show("auth");
}

init();
