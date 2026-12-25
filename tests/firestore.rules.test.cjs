const fs = require("node:fs");
const { initializeTestEnvironment, assertSucceeds, assertFails } = require("@firebase/rules-unit-testing");
const { doc, getDoc, setDoc, getDocs, collection } = require("firebase/firestore");

const projectId = "demo-with-u-rules";
const profile = {
  uid: "user-a",
  email: "a@example.com",
  name: "Test User",
  dob: "1998-01-01",
  age: 28,
  gender: "Prefer not to say",
  country: "Nepal",
  city: "Butwal",
  habits: [],
  interests: ["Travel"],
  bio: "Test profile",
  intentions: ["Friendship"],
  photoUrls: [],
  mainPhotoUrl: "",
  profileComplete: false,
  discoverable: false,
  onboardingStep: 0
};

async function main() {
  const env = await initializeTestEnvironment({
    projectId,
    firestore: { rules: fs.readFileSync("firestore.rules", "utf8") }
  });

  try {
    const verified = env.authenticatedContext("user-a", {
      email: "a@example.com",
      email_verified: true
    }).firestore();

    await assertSucceeds(setDoc(doc(verified, "users/user-a"), profile));
    await assertSucceeds(getDoc(doc(verified, "users/user-a")));

    const otherUser = env.authenticatedContext("user-b", {
      email: "b@example.com",
      email_verified: true
    }).firestore();
    await assertFails(getDoc(doc(otherUser, "users/user-a")));
    await assertFails(getDocs(collection(otherUser, "users")));

    const unverified = env.authenticatedContext("user-c", {
      email: "c@example.com",
      email_verified: false
    }).firestore();
    await assertFails(setDoc(doc(unverified, "users/user-c"), {
      ...profile, uid: "user-c", email: "c@example.com"
    }));

    const attemptPublic = env.authenticatedContext("user-a", {
      email: "a@example.com",
      email_verified: true
    }).firestore();
    await assertFails(setDoc(doc(attemptPublic, "users/user-a"), {
      ...profile, discoverable: true
    }, { merge: true }));
    await assertFails(getDoc(doc(verified, "matches/match-1")));

    console.log("PASS: own profile access, private user listing, email verification, discoverability lock, and closed match collection.");
  } finally {
    await env.cleanup();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
