import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile, sendEmailVerification, sendPasswordResetEmail, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getFirestore, doc, setDoc, getDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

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
const main = document.querySelector("main");
const topActions = document.querySelector(".top-actions");
const originalMain = main.innerHTML;
const originalTopActions = topActions.innerHTML;
const footer = document.querySelector("footer");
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

document.getElementById("forgot-password").addEventListener("click", async () => {
  const emailInput = document.querySelector('#login-form input[name="email"]');
  const email = String(emailInput.value || "").trim().toLowerCase();
  if (!email) {
    setStatus("login-status", "Enter your email address first, then choose Forgot password.");
    emailInput.focus();
    return;
  }
  const button = document.getElementById("forgot-password");
  button.disabled = true;
  try {
    await sendPasswordResetEmail(auth, email);
    setStatus("login-status", "If an account exists for this email, a password reset link has been sent. Check your inbox and spam folder.", true);
  } catch (error) {
    setStatus("login-status", friendlyAuthError(error));
  } finally {
    button.disabled = false;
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
    loginDialog.close();
    form.reset();
    // onAuthStateChanged renders the signed-in space once; avoid a duplicate member screen.
  } catch (error) {
    setStatus("login-status", friendlyAuthError(error));
  } finally {
    submit.disabled = false; submit.innerHTML = 'Log in <span>↗</span>';
  }
});


const DISCOVER_ENDPOINT = "https://hbmpbmywwapozrmwsvle.supabase.co/functions/v1/discover-profiles";
const MATCHING_ENDPOINT = "https://hbmpbmywwapozrmwsvle.supabase.co/functions/v1/with-u-matching";
async function matchingRequest(user, payload) {
  const token = await user.getIdToken();
  const response = await fetch(MATCHING_ENDPOINT, {
    method:"POST",
    headers:{"Authorization":"Bearer "+token,"apikey":SUPABASE_PUBLIC_KEY,"Content-Type":"application/json"},
    body:JSON.stringify(payload)
  });
  const result = await response.json().catch(()=>({}));
  if (!response.ok) throw new Error(result.error || "Matching service is temporarily unavailable.");
  return result;
}
const SUPABASE_PUBLIC_KEY = "sb_publishable_5qTAO7rm_1cp4K2BkWc-vw_kDjqpC4f";
async function discoverRequest(user, payload) {
  const token = await user.getIdToken();
  const response = await fetch(DISCOVER_ENDPOINT, {
    method:"POST",
    headers:{"Authorization":"Bearer "+token,"apikey":SUPABASE_PUBLIC_KEY,"Content-Type":"application/json"},
    body:JSON.stringify(payload)
  });
  const result = await response.json().catch(()=>({}));
  if (!response.ok) throw new Error(result.error || "Discover is temporarily unavailable.");
  return result;
}
function renderDiscoverCards(profiles) {
  const host = document.getElementById("discover-results");
  if (!host) return;
  if (!profiles.length) {
    host.innerHTML = '<div class="discover-empty"><span>♡</span><h3>No profiles to show yet</h3><p>As more people choose to appear in Discover, you will find them here.</p></div>';
    return;
  }
  let current = 0;
  const likedThisVisit = new Set();
  const renderCurrent = () => {
    if (current >= profiles.length) {
      host.innerHTML = '<div class="discover-empty swipe-finished"><span>✦</span><h3>You are all caught up</h3><p>You have viewed everyone currently available. Come back later to meet more people.</p><button type="button" class="btn btn-soft" id="swipe-restart">View profiles again</button></div>';
      document.getElementById("swipe-restart")?.addEventListener("click", () => { current = 0; renderCurrent(); });
      return;
    }
    const person = profiles[current];
    const photos = Array.isArray(person.photo_urls) ? person.photo_urls : [];
    const hero = person.main_photo_url || photos[0] || "";
    const place = [person.city,person.country].filter(Boolean).join(", ");
    const tags = [...(person.intentions || []), ...(person.interests || [])].slice(0,5);
    host.innerHTML = `
      <div class="swipe-counter">${current + 1} of ${profiles.length} people</div>
      <article class="swipe-card" id="active-swipe-card">
        <img class="swipe-hero" src="${safeText(hero)}" alt="Profile photo of ${safeText(person.display_name)}" draggable="false">
        <div class="swipe-photo-count">${photos.length} photos</div>
        <div class="swipe-card-shade"></div>
        <div class="swipe-profile-copy">
          <div class="swipe-name-line"><h3>${safeText(person.display_name)}</h3><span>${Number(person.age)||""}</span></div>
          <p class="swipe-location">⌖ ${safeText(place || "Location not added")}</p>
          <p class="swipe-bio">${safeText(person.bio || "A WITH U member looking to make a connection.")}</p>
          <div class="swipe-tags">${tags.map(tag=>`<span>${safeText(tag)}</span>`).join("")}</div>
          <div class="swipe-extra-photos">${photos.slice(0,5).map(url=>`<img src="${safeText(url)}" alt="Additional profile photo" loading="lazy">`).join("")}</div>
        </div>
        <span class="swipe-stamp swipe-like-stamp">LIKE</span><span class="swipe-stamp swipe-pass-stamp">PASS</span>
      </article>
      <div class="swipe-actions">
        <button type="button" class="swipe-action swipe-pass" id="swipe-pass" aria-label="Pass on profile">×</button>
        <button type="button" class="swipe-action swipe-like" id="swipe-like" aria-label="Like profile">♥</button>
      </div>
      <p class="swipe-hint">Swipe right to like · Swipe left to pass</p>
      <div class="swipe-safety-actions"><button type="button" id="report-profile">Report</button><button type="button" id="block-profile">Block</button></div>`;
    const card = document.getElementById("active-swipe-card");
    card.querySelectorAll(".swipe-extra-photos img").forEach(thumb => thumb.addEventListener("click", () => {
      const heroImage = card.querySelector(".swipe-hero");
      if (heroImage) heroImage.src = thumb.src;
    }));
    let busy = false;
    const finish = async (liked) => {
      if (busy) return;
      busy = true;
      document.getElementById("swipe-pass").disabled = true;
      document.getElementById("swipe-like").disabled = true;
      try {
        const result = await matchingRequest(window.withUCurrentUser, {
          action: liked ? "like" : "pass",
          target_id: person.user_id
        });
        if (liked && result.matched) {
          current++;
          notify("IT'S A MATCH! You both liked each other.");
          await window.withULoadMatches();
          window.withUShowMatches();
        } else if (liked) {
          notify("Like sent!");
          current++;
          renderCurrent();
        } else {
          current++;
          renderCurrent();
        }
      } catch(error) {
        notify(error.message || "Could not save your choice. Try again.");
        busy = false;
        document.getElementById("swipe-pass")?.removeAttribute("disabled");
        document.getElementById("swipe-like")?.removeAttribute("disabled");
      }
    };
    document.getElementById("swipe-pass").addEventListener("click", () => finish(false));
    document.getElementById("swipe-like").addEventListener("click", () => finish(true));
    document.getElementById("report-profile").addEventListener("click", async () => {
      const reason = prompt("Why are you reporting this profile? Please provide a short reason.");
      if (!reason || reason.trim().length < 3) return;
      try {
        await matchingRequest(window.withUCurrentUser,{action:"report",target_id:person.user_id,reason:reason.trim()});
        notify("Report submitted. Thank you for helping keep WITH U safe.");
      } catch(error) { notify(error.message); }
    });
    document.getElementById("block-profile").addEventListener("click", async () => {
      if (!confirm("Block this person? Their profile and conversation will no longer be available to you.")) return;
      try {
        await matchingRequest(window.withUCurrentUser,{action:"block",target_id:person.user_id});
        notify("This profile has been blocked.");
        current++;
        renderCurrent();
      } catch(error) { notify(error.message); }
    });
    let startX = 0, startY = 0, deltaX = 0, dragging = false;
    card.addEventListener("pointerdown", event => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      startX = event.clientX; startY = event.clientY; deltaX = 0; dragging = true;
      card.setPointerCapture?.(event.pointerId);
    });
    card.addEventListener("pointermove", event => {
      if (!dragging) return;
      deltaX = event.clientX - startX;
      const deltaY = event.clientY - startY;
      if (Math.abs(deltaX) > Math.abs(deltaY)) {
        card.style.transform = `translate(${deltaX}px,${Math.max(-12,Math.min(12,deltaX*.035))}px) rotate(${deltaX*.045}deg)`;
        card.classList.toggle("drag-like",deltaX>35);
        card.classList.toggle("drag-pass",deltaX< -35);
      }
    });
    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      if (deltaX > 85) finish(true);
      else if (deltaX < -85) finish(false);
      else { card.style.transform = ""; card.classList.remove("drag-like","drag-pass"); }
    };
    card.addEventListener("pointerup",endDrag);
    card.addEventListener("pointercancel",endDrag);
  };
  renderCurrent();
}
function safeText(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
async function showMemberHome(user) {
  window.withUCurrentUser = user;
  let profile = {};
  try {
    const snap = await getDoc(doc(db, "users", user.uid));
    if (snap.exists()) profile = snap.data();
  } catch (error) {
    console.error("Could not load member profile", error);
    notify("Your profile could not be loaded. Please refresh and try again.");
  }
  const displayNameRaw = profile.name || user.displayName || "WITH U member";
  const displayName = safeText(displayNameRaw);
  const email = safeText(user.email || "");
  const initials = safeText(displayNameRaw.trim().split(/\\s+/).slice(0,2).map(part => part[0] || "").join("").toUpperCase());
  const selectedIntentions = Array.isArray(profile.intentions) ? profile.intentions : [];
  const selectedInterests = Array.isArray(profile.interests) ? profile.interests : [];
  const intentionOptions = ["Friendship","New People & Connections","Casual Dating","Serious Relationship","Long-term Commitment","Travel Companion","Language Exchange","Activity Partner"];
  const interestOptions = ["Travel","Hiking & Outdoors","Food","Music","Movies","Fitness","Reading","Technology","Photography","Languages","Culture"];
  const checkOptions = (items, selected, group) => items.map(item => `<label class="profile-check"><input type="checkbox" name="${group}" value="${safeText(item)}" ${selected.includes(item) ? "checked" : ""}><span>${safeText(item)}</span></label>`).join("");
  main.innerHTML = `
    <section class="member-home">
      <div class="member-welcome"><div class="member-avatar">${initials}</div><div><div class="eyebrow">YOUR WITH U SPACE</div><h1>Welcome, ${displayName}!</h1><p>${email}</p></div></div>
      <div class="member-panel"><div class="member-panel-icon">♡</div><div><h2>Let's build your profile</h2><p>Add a little about yourself and choose the connections you would like to make. You can edit these details later.</p><span class="member-status">Email verified</span></div></div>
      <form class="profile-editor" id="profile-editor">
        <div class="profile-section-head"><div><span class="eyebrow">STEP 1 · YOUR DETAILS</span><h2>About you</h2></div><span class="profile-save-state" id="profile-save-state">Saved details load automatically</span></div>
        <div class="profile-fields">
          <label>Display name<input name="profileName" maxlength="80" required value="${safeText(profile.name || user.displayName || "")}"></label>
          <label>Country<input name="profileCountry" maxlength="80" value="${safeText(profile.country || "")}"></label>
          <label>City<input name="profileCity" maxlength="80" value="${safeText(profile.city || "")}"></label>
          <label class="profile-wide">Short bio<textarea name="bio" maxlength="500" rows="4" placeholder="Tell people a little about yourself…">${safeText(profile.bio || "")}</textarea><small>Up to 500 characters.</small></label>
        </div>
        <div class="profile-choice-block"><h3>What kind of connection are you looking for?</h3><p>Select all that feel right. You can change these any time.</p><div class="profile-check-grid">${checkOptions(intentionOptions,selectedIntentions,"intentions")}</div></div>
        <div class="profile-choice-block"><h3>Your interests</h3><p>Choose a few things you enjoy.</p><div class="profile-check-grid">${checkOptions(interestOptions,selectedInterests,"interests")}</div></div>
        <div class="profile-editor-actions"><p id="profile-status" class="profile-status" role="status" aria-live="polite"></p><button class="btn btn-primary btn-large" type="submit" id="save-profile">Save profile</button></div>
      </form>
      <section class="photo-next-step"><div class="photo-upload-copy"><span class="eyebrow">STEP 2 · PROFILE PHOTOS</span><h2>Add your photos</h2><p>Add at least 3 clear photos so people can recognise you. JPG, PNG or WebP · Maximum 5 MB each.</p><span class="photo-requirement" id="photo-count">${(Array.isArray(profile.photoUrls)?profile.photoUrls.length:0)} / 3 minimum photos added</span><label class="photo-upload-button" for="profile-photo-input">＋ Choose photos</label><input id="profile-photo-input" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden><p id="photo-upload-status" class="photo-upload-status" role="status" aria-live="polite"></p></div><div class="profile-photo-grid" id="profile-photo-grid">${(Array.isArray(profile.photoUrls)?profile.photoUrls:[]).map((url,index) => `<article class="profile-photo-card"><img src="${safeText(url)}" alt="Your profile photo" loading="lazy"><span class="photo-main-tag" ${(profile.mainPhotoUrl || profile.photoUrls?.[0])===url ? "" : "hidden"}>MAIN PHOTO</span><div class="photo-card-actions"><button type="button" data-photo-action="main" data-photo-index="${index}" ${(profile.mainPhotoUrl || profile.photoUrls?.[0])===url ? "disabled" : ""}>Set main</button><button type="button" class="photo-delete-action" data-photo-action="delete" data-photo-index="${index}" ${(profile.photoUrls||[]).length<=3 ? "disabled" : ""}>Delete</button></div></article>`).join("")}</div></section>
      <section class="discover-control-panel" id="discover-control-panel">
        <div><span class="eyebrow">STEP 3 · DISCOVER</span><h2>Your visibility</h2><p>Your profile stays private until you choose to publish it. Only your display name, age, location, bio, interests and selected photos appear.</p><span class="discover-visibility-state" id="discover-visibility-state">${profile.discoverable ? "Your profile is visible in Discover." : "Your profile is private."}</span></div>
        <div class="discover-control-actions"><button type="button" class="btn btn-primary" id="toggle-discover">${profile.discoverable ? "Remove from Discover" : "Show me in Discover"}</button><button type="button" class="btn btn-soft" id="open-discover">Explore people</button></div>
      </section>
      <section class="discover-browser" id="discover-browser"><div class="discover-browser-head"><div><span class="eyebrow">MEET PEOPLE</span><h2>Discover</h2><p>Find people by shared interests and intentions.</p></div><div class="discover-page-actions"><button type="button" class="btn btn-soft" id="open-matches">♡ Matches</button><button type="button" class="btn btn-soft" id="back-to-profile">Edit profile</button><button type="button" class="btn btn-soft" id="refresh-discover">Refresh</button></div></div><p class="discover-status" id="discover-status" role="status" aria-live="polite"></p><div class="discover-results" id="discover-results"><div class="discover-empty"><span>♡</span><h3>Ready when you are</h3><p>Choose Explore people to see members who have opted in.</p></div></div>
        <section class="matches-screen" id="matches-screen" hidden><div class="matches-heading"><button type="button" class="btn btn-soft" id="back-to-discover">← Discover</button><h2>Your Matches</h2><p>People who liked you back.</p></div><div id="matches-list" class="matches-list"></div></section>
        <section class="chat-screen" id="chat-screen" hidden><div class="chat-heading"><button type="button" class="btn btn-soft" id="back-to-matches">← Matches</button><div id="chat-person-title">Conversation</div></div><div id="chat-messages" class="chat-messages"></div><form id="chat-compose" class="chat-compose"><input name="message" maxlength="2000" placeholder="Write a message…" autocomplete="off" required><button type="submit" class="btn btn-primary">Send</button></form></section>
      </section>\n      <p class="member-note">Your profile stays private until you choose to appear in Discover. Likes, mutual matches, private chat, blocking and reporting are available. Voice and video calling are planned for a later update.</p>
    </section>`;
  topActions.innerHTML = `<span class="member-top-email">${email}</span><button class="btn btn-ghost" id="member-logout">Log out</button>`;
  footer.hidden = true;
  document.body.dataset.signedIn = "true";
  const editor = document.getElementById("profile-editor");
  editor.addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const saveButton = document.getElementById("save-profile");
    const status = document.getElementById("profile-status");
    const state = document.getElementById("profile-save-state");
    const name = String(data.get("profileName") || "").trim();
    if (!name) { status.textContent = "Please enter your display name."; return; }
    const intentions = data.getAll("intentions").map(String);
    const interests = data.getAll("interests").map(String);
    saveButton.disabled = true;
    saveButton.textContent = "Saving…";
    status.textContent = "";
    try {
      await setDoc(doc(db, "users", user.uid), {
        name,
        country: String(data.get("profileCountry") || "").trim(),
        city: String(data.get("profileCity") || "").trim(),
        bio: String(data.get("bio") || "").trim(),
        intentions,
        interests,
        profileComplete: false,
        profileUpdatedAt: serverTimestamp()
      }, {merge:true});
      await updateProfile(user, {displayName:name});
      profile.name = name;
      profile.country = String(data.get("profileCountry") || "").trim();
      profile.city = String(data.get("profileCity") || "").trim();
      profile.bio = String(data.get("bio") || "").trim();
      profile.intentions = intentions;
      profile.interests = interests;
      if (profile.discoverable) await discoverRequest(user, {action:"publish",profile:{...profile,dob:profile.dob}});
      status.textContent = "Your profile details have been saved.";
      status.classList.add("success");
      state.textContent = "Saved just now";
      notify("Profile saved. Opening Discover…");
      document.querySelector(".member-home").classList.add("discover-mode");
      window.scrollTo({top:0,behavior:"instant"});
      await loadDiscover();
      const heading = document.querySelector(".member-welcome h1");
      if (heading) heading.textContent = "Welcome, " + name + "!";
      const avatar = document.querySelector(".member-avatar");
      if (avatar) avatar.textContent = name.trim().split(/\\s+/).slice(0,2).map(part => part[0] || "").join("").toUpperCase();
    } catch (error) {
      console.error("Profile save failed", error);
      status.textContent = friendlyAuthError(error);
      status.classList.remove("success");
    } finally {
      saveButton.disabled = false;
      saveButton.textContent = "Save profile";
    }
  });
  const photoGrid = document.getElementById("profile-photo-grid");
  const renderPhotoGrid = () => {
    const urls = Array.isArray(profile.photoUrls) ? profile.photoUrls : [];
    const mainUrl = profile.mainPhotoUrl || urls[0] || "";
    photoGrid.innerHTML = urls.map((url,index) => `<article class="profile-photo-card"><img src="${safeText(url)}" alt="Your profile photo" loading="lazy"><span class="photo-main-tag" ${mainUrl===url ? "" : "hidden"}>MAIN PHOTO</span><div class="photo-card-actions"><button type="button" data-photo-action="main" data-photo-index="${index}" ${mainUrl===url ? "disabled" : ""}>Set main</button><button type="button" class="photo-delete-action" data-photo-action="delete" data-photo-index="${index}" ${urls.length<=3 ? "disabled" : ""}>Delete</button></div></article>`).join("");
  };
  photoGrid.addEventListener("click", async event => {
    const button = event.target.closest("button[data-photo-action]");
    if (!button || button.disabled) return;
    const index = Number(button.dataset.photoIndex);
    const urls = Array.isArray(profile.photoUrls) ? [...profile.photoUrls] : [];
    const selectedUrl = urls[index];
    if (!selectedUrl) return;
    const action = button.dataset.photoAction;
    const status = document.getElementById("photo-upload-status");
    const count = document.getElementById("photo-count");
    const buttons = photoGrid.querySelectorAll("button");
    buttons.forEach(item => item.disabled = true);
    try {
      if (action === "main") {
        await setDoc(doc(db, "users", user.uid), {mainPhotoUrl:selectedUrl, profileUpdatedAt:serverTimestamp()}, {merge:true});
        profile.mainPhotoUrl = selectedUrl;
        if (profile.discoverable) await discoverRequest(user,{action:"publish",profile});
        status.textContent = "Main profile photo updated.";
      } else if (action === "delete") {
        if (urls.length <= 3) throw new Error("Keep at least 3 profile photos. Add another photo before deleting this one.");
        if (!confirm("Delete this profile photo permanently?")) return;
        const photoPath = decodeURIComponent(new URL(selectedUrl).pathname.split("/profile-photos/")[1] || "");
        if (!photoPath || !photoPath.startsWith(user.uid + "/")) throw new Error("This photo does not belong to your account.");
        const idToken = await user.getIdToken();
        const response = await fetch("https://hbmpbmywwapozrmwsvle.supabase.co/functions/v1/upload-profile-photo", {
          method:"POST",
          headers:{"Authorization":"Bearer "+idToken,"apikey":"sb_publishable_5qTAO7rm_1cp4K2BkWc-vw_kDjqpC4f","Content-Type":"application/json"},
          body:JSON.stringify({action:"delete",path:photoPath})
        });
        const result = await response.json().catch(()=>({}));
        if (!response.ok || !result.deleted) throw new Error(result.error || "Could not delete this photo.");
        urls.splice(index,1);
        profile.photoUrls = urls;
        const nextMain = profile.mainPhotoUrl === selectedUrl ? (urls[0] || "") : profile.mainPhotoUrl;
        profile.mainPhotoUrl = nextMain;
        await setDoc(doc(db,"users",user.uid),{photoUrls:urls,mainPhotoUrl:nextMain,profileUpdatedAt:serverTimestamp()},{merge:true});
        if (profile.discoverable) await discoverRequest(user,{action:"publish",profile});
        status.textContent = "Photo deleted successfully.";
      }
      status.classList.add("success");
      count.textContent = (profile.photoUrls || []).length + " / 3 minimum photos added";
      renderPhotoGrid();
    } catch(error) {
      status.textContent = error.message || "Could not update this photo.";
      status.classList.remove("success");
    } finally {
      photoGrid.querySelectorAll("button").forEach(item => item.disabled = item.dataset.photoAction === "delete" && (profile.photoUrls || []).length <= 3 || item.dataset.photoAction === "main" && (profile.photoUrls || [])[Number(item.dataset.photoIndex)] === (profile.mainPhotoUrl || (profile.photoUrls || [])[0]));
    }
  });
  const photoInput = document.getElementById("profile-photo-input");
  photoInput.addEventListener("change", async () => {
    const files = Array.from(photoInput.files || []);
    photoInput.value = "";
    if (!files.length) return;
    const current = Array.isArray(profile.photoUrls) ? [...profile.photoUrls] : [];
    if (current.length + files.length > 6) {
      document.getElementById("photo-upload-status").textContent = "You can add up to 6 profile photos.";
      return;
    }
    const status = document.getElementById("photo-upload-status");
    const count = document.getElementById("photo-count");
    const grid = document.getElementById("profile-photo-grid");
    photoInput.disabled = true;
    for (const file of files) {
      if (!["image/jpeg","image/png","image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
        status.textContent = "Each photo must be JPG, PNG or WebP and no larger than 5 MB.";
        continue;
      }
      status.textContent = "Uploading " + file.name + "…";
      try {
        const idToken = await user.getIdToken();
        const body = new FormData();
        body.append("file", file, file.name);
        const response = await fetch("https://hbmpbmywwapozrmwsvle.supabase.co/functions/v1/upload-profile-photo", {
          method: "POST",
          headers: {
            "Authorization": "Bearer " + idToken,
            "apikey": "sb_publishable_5qTAO7rm_1cp4K2BkWc-vw_kDjqpC4f"
          },
          body
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.publicUrl) throw new Error(result.error || "Photo upload failed. Please try again.");
        current.push(result.publicUrl);
        await setDoc(doc(db, "users", user.uid), {photoUrls:current, profileUpdatedAt:serverTimestamp()}, {merge:true});
        profile.photoUrls = [...current];
        if (!profile.mainPhotoUrl) {
          profile.mainPhotoUrl = result.publicUrl;
          await setDoc(doc(db,"users",user.uid),{mainPhotoUrl:result.publicUrl},{merge:true});
        }
        if (profile.discoverable) await discoverRequest(user,{action:"publish",profile});
        renderPhotoGrid();
        count.textContent = current.length + " / 3 minimum photos added";
        status.textContent = current.length >= 3 ? "Photo saved. Your minimum photo requirement is complete." : "Photo saved. Add " + (3-current.length) + " more to reach the minimum.";
        status.classList.add("success");
      } catch (error) {
        console.error("Profile photo upload failed", error);
        status.textContent = error.message || "Could not upload this photo.";
        status.classList.remove("success");
      }
    }
    photoInput.disabled = false;
  });
  const visibilityState = document.getElementById("discover-visibility-state");
  const visibilityButton = document.getElementById("toggle-discover");
  const discoverStatus = document.getElementById("discover-status");
  async function loadDiscover() {
    discoverStatus.textContent = "Finding people…";
    try {
      const result = await discoverRequest(user,{action:"list"});
      renderDiscoverCards(result.profiles || []);
      discoverStatus.textContent = (result.profiles || []).length ? "Showing members who chose to appear in Discover." : "No profiles available yet.";
    } catch(error) {
      discoverStatus.textContent = error.message || "Could not load profiles.";
    }
  }
  let activeMatchId = null;
  let activeMatchProfile = null;
  let chatRefreshTimer = null;
  async function loadMatches() {
    const result = await matchingRequest(user,{action:"matches"});
    const host = document.getElementById("matches-list");
    if (!host) return;
    const matches = result.matches || [];
    if (!matches.length) {
      host.innerHTML = '<div class="discover-empty"><span>♡</span><h3>No matches yet</h3><p>When someone you liked likes you back, you will find them here.</p></div>';
      return;
    }
    host.innerHTML = matches.map(match => {
      const p = match.profile || {};
      return `<button type="button" class="match-row" data-match-id="${safeText(match.id)}" data-other-id="${safeText(match.other_user_id)}"><img src="${safeText(p.main_photo_url || "")}" alt=""><span><b>${safeText(p.display_name || "WITH U member")}</b><small>${safeText([p.city,p.country].filter(Boolean).join(", "))}</small></span><i>Message →</i></button>`;
    }).join("");
    host.querySelectorAll("[data-match-id]").forEach(button => button.addEventListener("click", async () => {
      const match = matches.find(item => item.id === button.dataset.matchId);
      if (match) await openChat(match);
    }));
  }
  window.withULoadMatches = loadMatches;
  window.withUShowMatches = showMatchesView;
  function showMatchesView() {
    document.getElementById("discover-results").hidden = true;
    document.getElementById("matches-screen").hidden = false;
    document.getElementById("chat-screen").hidden = true;
    document.getElementById("discover-status").textContent = "";
  }
  async function openChat(match) {
    activeMatchId = match.id;
    activeMatchProfile = match.profile || null;
    document.getElementById("discover-results").hidden = true;
    document.getElementById("matches-screen").hidden = true;
    document.getElementById("chat-screen").hidden = false;
    document.getElementById("chat-person-title").textContent = activeMatchProfile?.display_name || "WITH U member";
    await loadChatMessages();
    clearInterval(chatRefreshTimer);
    chatRefreshTimer = setInterval(() => { if (activeMatchId) loadChatMessages().catch(()=>{}); }, 8000);
  }
  async function loadChatMessages() {
    if (!activeMatchId) return;
    const result = await matchingRequest(user,{action:"messages",match_id:activeMatchId});
    const host = document.getElementById("chat-messages");
    host.innerHTML = (result.messages || []).map(message => `<div class="chat-bubble ${message.sender_id === user.uid ? "mine" : "theirs"}">${safeText(message.body)}<small>${new Date(message.created_at).toLocaleString()}</small></div>`).join("") || '<p class="chat-empty">Say hello and start the conversation.</p>';
    host.scrollTop = host.scrollHeight;
  }
  document.getElementById("open-matches").addEventListener("click", async () => {
    try { await loadMatches(); showMatchesView(); }
    catch(error) { notify(error.message); }
  });
  document.getElementById("back-to-discover").addEventListener("click", () => {
    document.getElementById("matches-screen").hidden = true;
    document.getElementById("chat-screen").hidden = true;
    document.getElementById("discover-results").hidden = false;
  });
  document.getElementById("back-to-matches").addEventListener("click", async () => {
    clearInterval(chatRefreshTimer); activeMatchId = null;
    document.getElementById("chat-screen").hidden = true;
    await loadMatches(); showMatchesView();
  });
  document.getElementById("chat-compose").addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const input = form.elements.message;
    const message = input.value.trim();
    if (!message || !activeMatchId) return;
    const button = form.querySelector("button");
    button.disabled = true;
    try {
      await matchingRequest(user,{action:"send_message",match_id:activeMatchId,message});
      input.value = "";
      await loadChatMessages();
    } catch(error) { notify(error.message); }
    finally { button.disabled = false; input.focus(); }
  });
  document.getElementById("open-discover").addEventListener("click", async () => {
    document.querySelector(".member-home").classList.add("discover-mode");
    window.scrollTo({top:0,behavior:"instant"});
    await loadDiscover();
  });
  document.getElementById("back-to-profile").addEventListener("click", () => {
    document.querySelector(".member-home").classList.remove("discover-mode");
    window.scrollTo({top:0,behavior:"instant"});
  });
  document.getElementById("refresh-discover").addEventListener("click", loadDiscover);
  visibilityButton.addEventListener("click", async () => {
    visibilityButton.disabled = true;
    visibilityButton.textContent = "Please wait…";
    try {
      if (profile.discoverable) {
        await discoverRequest(user,{action:"unpublish"});
        profile.discoverable = false;
        await setDoc(doc(db,"users",user.uid),{discoverable:false,profileUpdatedAt:serverTimestamp()},{merge:true});
        visibilityState.textContent = "Your profile is private.";
        visibilityButton.textContent = "Show me in Discover";
        notify("Your profile is now private.");
      } else {
        const photoUrls = Array.isArray(profile.photoUrls) ? profile.photoUrls : [];
        if (photoUrls.length < 3) throw new Error("Add at least 3 photos before publishing your profile.");
        const formData = new FormData(editor);
        const freshProfile = {
          ...profile,
          name:String(formData.get("profileName")||"").trim(),
          country:String(formData.get("profileCountry")||"").trim(),
          city:String(formData.get("profileCity")||"").trim(),
          bio:String(formData.get("bio")||"").trim(),
          intentions:formData.getAll("intentions").map(String),
          interests:formData.getAll("interests").map(String),
          dob:profile.dob,
          photoUrls,
          mainPhotoUrl:profile.mainPhotoUrl || photoUrls[0]
        };
        await discoverRequest(user,{action:"publish",profile:freshProfile});
        profile = {...profile,...freshProfile,discoverable:true};
        await setDoc(doc(db,"users",user.uid),{discoverable:true,profileUpdatedAt:serverTimestamp()},{merge:true});
        visibilityState.textContent = "Your profile is visible in Discover.";
        visibilityButton.textContent = "Remove from Discover";
        notify("Your profile is now visible in Discover.");
      }
    } catch(error) {
      discoverStatus.textContent = error.message || "Could not update visibility.";
      notify(error.message || "Could not update visibility.");
    } finally {
      visibilityButton.disabled = false;
    }
  });
  document.getElementById("member-logout").addEventListener("click", async () => {
    await signOut(auth);
    location.reload();
  });
  window.scrollTo({top:0,behavior:"smooth"});
}
if (auth) {
  onAuthStateChanged(auth, user => {
    if (user && user.emailVerified) {
      showMemberHome(user);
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
