import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile, sendEmailVerification, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getFirestore, doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

/*
 * IMPORTANT: Add your Firebase Web App config below.
 * Firebase Console → Project settings → Your apps → Web app → SDK setup.
 * These values are public web-app identifiers, not private service-account keys.
 */
const firebaseConfig = {
  apiKey: "AIzaSyB2xFTHpCu5XOUs4sgQBnjrbHqPiLe7EW4",
  authDomain: "with-u-cde23.firebaseapp.com",
  projectId: "with-u-cde23",
  storageBucket: "with-u-cde23.firebasestorage.app",
  messagingSenderId: "855712804818",
  appId: "1:855712804818:web:4000846a5b60c7cda9620b",
  measurementId: "G-ZCXQ2CR4QZ"
};
const firebaseReady = Object.values(firebaseConfig).every(value => value && !value.includes("PASTE_"));
let auth = null;
let db = null;
if (firebaseReady) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
}

const signupDialog = document.getElementById("signup-dialog");
const loginDialog = document.getElementById("login-dialog");
const toast = document.getElementById("toast");
let toastTimer;
function notify(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 4000);
}
function setStatus(id, message, success = false) {
  const node = document.getElementById(id);
  node.textContent = message;
  node.classList.add("show");
  node.classList.toggle("success", success);
}
function clearStatus(id) {
  const node = document.getElementById(id);
  node.textContent = "";
  node.classList.remove("show", "success");
}
function openDialog(id) {
  document.getElementById(id).showModal();
  clearStatus(id === "signup-dialog" ? "signup-status" : "login-status");
}
document.querySelectorAll('[data-action="signup"],[data-open="signup-dialog"]').forEach(button => button.addEventListener("click", () => openDialog("signup-dialog")));
document.querySelectorAll('[data-action="login"],[data-open="login-dialog"]').forEach(button => button.addEventListener("click", () => openDialog("login-dialog")));
document.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => document.getElementById(button.dataset.close).close()));
document.querySelector('[data-action="explore"]').addEventListener("click", () => document.getElementById("discover").scrollIntoView({behavior:"smooth"}));

function ageFromDate(value) {
  const dob = new Date(value + "T00:00:00");
  if (!value || Number.isNaN(dob.getTime())) return 0;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  if (today.getMonth() < dob.getMonth() || (today.getMonth() === dob.getMonth() && today.getDate() < dob.getDate())) age--;
  return age;
}
function friendlyAuthError(error) {
  const code = error?.code || "";
  const messages = {
    "auth/email-already-in-use":"An account already exists with this email. Please log in.",
    "auth/invalid-email":"Please enter a valid email address.",
    "auth/weak-password":"Please choose a stronger password (at least 8 characters).",
    "auth/invalid-credential":"Email or password is incorrect.",
    "auth/user-not-found":"No account found with this email. Please create an account.",
    "auth/wrong-password":"Email or password is incorrect.",
    "auth/too-many-requests":"Too many attempts. Please wait and try again.",
    "auth/network-request-failed":"Network problem. Check your internet connection and try again.",
    "auth/operation-not-allowed":"Email/password sign-in is not enabled in Firebase yet."
  };
  return messages[code] || error?.message || "Something went wrong. Please try again.";
}

document.getElementById("signup-form").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const data = new FormData(form);
  const name = String(data.get("name")).trim();
  const dob = String(data.get("dob"));
  const email = String(data.get("email")).trim().toLowerCase();
  const password = String(data.get("password"));
  const confirmPassword = String(data.get("confirmPassword"));
  if (ageFromDate(dob) < 18) return setStatus("signup-status", "WITH U is only for adults aged 18 and above.");
  if (password.length < 8) return setStatus("signup-status", "Password must contain at least 8 characters.");
  if (password !== confirmPassword) return setStatus("signup-status", "Passwords do not match.");
  if (!firebaseReady) return setStatus("signup-status", "Firebase setup is not finished yet. The website is ready; add your Firebase Web App config and enable Email/Password sign-in to create real accounts.");
  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = true; submit.textContent = "Creating account…";
  try {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(credential.user, {displayName:name});
    await setDoc(doc(db, "users", credential.user.uid), {
      uid: credential.user.uid, name, dob, gender: data.get("gender"),
      country: String(data.get("country")).trim(), city: String(data.get("city")).trim(),
      email, createdAt: serverTimestamp(), profileComplete: false
    });
    await sendEmailVerification(credential.user);
    form.reset();
    setStatus("signup-status", "Account created! Please check your email and verify your address before continuing.", true);
    notify("Your WITH U account has been created. Check your email for verification.");
  } catch (error) {
    setStatus("signup-status", friendlyAuthError(error));
  } finally {
    submit.disabled = false; submit.innerHTML = 'Create account <span>↗</span>';
  }
});

document.getElementById("login-form").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const data = new FormData(form);
  if (!firebaseReady) return setStatus("login-status", "Firebase setup is not finished yet. Add your Firebase Web App config to enable login.");
  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = true; submit.textContent = "Signing in…";
  try {
    const credential = await signInWithEmailAndPassword(auth, String(data.get("email")).trim().toLowerCase(), String(data.get("password")));
    if (!credential.user.emailVerified) {
      await signOut(auth);
      setStatus("login-status", "Please verify your email first. Open the verification email sent when you registered.");
      return;
    }
    notify("Welcome back to WITH U!");
    loginDialog.close();
    form.reset();
  } catch (error) {
    setStatus("login-status", friendlyAuthError(error));
  } finally {
    submit.disabled = false; submit.innerHTML = 'Log in <span>↗</span>';
  }
});

if (auth) {
  onAuthStateChanged(auth, user => {
    if (user && user.emailVerified) {
      document.body.dataset.signedIn = "true";
    } else {
      delete document.body.dataset.signedIn;
    }
  });
}
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
window.addEventListener("load", () => {
  const splash = document.getElementById("splash-screen");
  if (splash) window.setTimeout(() => splash.remove(), 2800);
});
