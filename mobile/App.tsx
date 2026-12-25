import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator, Alert, Image, KeyboardAvoidingView, Platform, StatusBar,
  SafeAreaView, ScrollView, StyleSheet, Text, TextInput,
  TouchableOpacity, View
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import {
  createUserWithEmailAndPassword, onAuthStateChanged, reload, deleteUser,
  EmailAuthProvider, reauthenticateWithCredential, sendEmailVerification,
  signInWithEmailAndPassword, signOut, updateProfile, User
} from "firebase/auth";
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "./src/firebase";

const SUPABASE_URL = "https://hbmpbmywwapozrmwsvle.supabase.co";
const SUPABASE_PUBLIC_KEY = "sb_publishable_5qTAO7rm_1cp4K2BkWc-vw_kDjqpC4f";
const steps = ["Your name", "Date of birth", "Gender", "Your location", "Lifestyle", "Interests", "About you", "Photos", "Your intentions"];
const habitOptions = ["Non-smoker", "Occasional smoker", "Non-drinker", "Social drinker", "Fitness-focused", "Early bird", "Night owl", "Pet lover"];
const interestOptions = ["Travel", "Hiking & Outdoors", "Food", "Music", "Movies", "Fitness", "Reading", "Technology", "Photography", "Languages", "Culture", "Art", "Gaming"];
const intentionOptions = ["Friendship", "New People & Connections", "Casual Dating", "Serious Relationship", "Long-term Commitment", "Travel Companion", "Language Exchange", "Activity Partner"];

type Profile = {
  name: string; dob: string; gender: string; country: string; city: string;
  habits: string[]; interests: string[]; bio: string; intentions: string[];
  photoUrls: string[]; mainPhotoUrl: string; onboardingStep: number;
  profileComplete: boolean; discoverable: boolean;
};
const emptyProfile: Profile = {
  name:"",dob:"",gender:"",country:"",city:"",habits:[],interests:[],
  bio:"",intentions:[],photoUrls:[],mainPhotoUrl:"",onboardingStep:0,
  profileComplete:false,discoverable:false
};

function ageFromDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return 0;
  const date = new Date(value + "T00:00:00");
  if (Number.isNaN(date.getTime())) return 0;
  const now = new Date();
  let age = now.getFullYear() - date.getFullYear();
  if (now.getMonth() < date.getMonth() || (now.getMonth() === date.getMonth() && now.getDate() < date.getDate())) age--;
  return age;
}
function errorMessage(error: any) {
  const map: Record<string,string> = {
    "auth/email-already-in-use":"An account already exists with this email. Please log in.",
    "auth/invalid-email":"Please enter a valid email address.",
    "auth/weak-password":"Use a password with at least 8 characters.",
    "auth/invalid-credential":"Email or password is incorrect.",
    "auth/too-many-requests":"Too many attempts. Please wait and try again.",
    "auth/network-request-failed":"Network problem. Check your internet connection."
  };
  return map[error?.code] || error?.message || "Something went wrong. Please try again.";
}

export default function App() {
  const [user,setUser] = useState<User|null>(null);
  const [profile,setProfile] = useState<Profile>(emptyProfile);
  const [loading,setLoading] = useState(true);
  const [mode,setMode] = useState<"welcome"|"login"|"signup">("welcome");
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const [step,setStep] = useState(0);
  const [photoBusy,setPhotoBusy] = useState(false);
  const [showSamples,setShowSamples] = useState(false);
  const [memberTab,setMemberTab] = useState<"home"|"discover"|"matches"|"chat">("home");
  const [discoverProfiles,setDiscoverProfiles] = useState<any[]>([]);
  const [matches,setMatches] = useState<any[]>([]);
  const [selectedMatch,setSelectedMatch] = useState<any|null>(null);
  const [messages,setMessages] = useState<any[]>([]);
  const [draftMessage,setDraftMessage] = useState("");
  const [discoverPublished,setDiscoverPublished] = useState(false);
  const [reportingId,setReportingId] = useState("");
  const [reportReason,setReportReason] = useState("");
  const [memberBusy,setMemberBusy] = useState(false);
  const [showPhotoSettings,setShowPhotoSettings] = useState(false);
  const [deletePassword,setDeletePassword] = useState("");
  const [showDeleteConfirm,setShowDeleteConfirm] = useState(false);

  useEffect(() => onAuthStateChanged(auth, async current => {
    setUser(current);
    setMessage("");
    if (current?.emailVerified) {
      try {
        const snap = await getDoc(doc(db,"users",current.uid));
        const saved = snap.exists() ? snap.data() : {};
        const next = {...emptyProfile,...saved} as Profile;
        setProfile(next);
        setStep(Math.min(Math.max(Number(next.onboardingStep)||0,0),steps.length-1));
      } catch {
        setMessage("Could not load your profile. Please check your connection and try again.");
      }
    } else {
      setProfile(emptyProfile);
    }
    setLoading(false);
  }),[]);

  const verified = !!user?.emailVerified;
  const progress = useMemo(() => Math.round(((step+1)/steps.length)*100),[step]);

  async function createAccount() {
    if (!email.trim() || password.length < 8) { setMessage("Enter a valid email and a password with at least 8 characters."); return; }
    setBusy(true); setMessage("");
    try {
      const credential = await createUserWithEmailAndPassword(auth,email.trim().toLowerCase(),password);
      await sendEmailVerification(credential.user);
      setMessage("Account created. Check your email and tap the verification link. Then return here.");
    } catch(error) { setMessage(errorMessage(error)); }
    finally { setBusy(false); }
  }
  async function login() {
    if (!email.trim() || !password) { setMessage("Enter your email and password."); return; }
    setBusy(true); setMessage("");
    try {
      const credential = await signInWithEmailAndPassword(auth,email.trim().toLowerCase(),password);
      await reload(credential.user);
      if (!credential.user.emailVerified) {
        await signOut(auth);
        setMessage("Your email is not verified yet. Open the verification email, verify your address, then log in again.");
      }
    } catch(error) { setMessage(errorMessage(error)); }
    finally { setBusy(false); }
  }
  async function resendVerification() {
    if (!user) return;
    setBusy(true); setMessage("");
    try {
      await sendEmailVerification(user);
      setMessage("A new verification email has been sent. Check your inbox and spam folder.");
    } catch(error) { setMessage(errorMessage(error)); }
    finally { setBusy(false); }
  }
  async function checkVerification() {
    if (!user) return;
    setBusy(true); setMessage("");
    try {
      await reload(user);
      if (auth.currentUser?.emailVerified) {
        const fresh = auth.currentUser;
        setUser(fresh);
        const snap = await getDoc(doc(db,"users",fresh.uid));
        const saved = snap.exists()?snap.data():{};
        const next = {...emptyProfile,...saved} as Profile;
        setProfile(next); setStep(Math.min(Math.max(Number(next.onboardingStep)||0,0),steps.length-1));
      } else setMessage("We have not received confirmation yet. Verify the email, then try again.");
    } catch(error) { setMessage(errorMessage(error)); }
    finally { setBusy(false); }
  }

  async function persist(next: Profile, nextStep: number) {
    if (!user) return;
    await setDoc(doc(db,"users",user.uid),{
      ...next,uid:user.uid,email:user.email,onboardingStep:nextStep,
      profileUpdatedAt:serverTimestamp()
    },{merge:true});
    setProfile(next); setStep(nextStep);
  }
  function patch<K extends keyof Profile>(key: K, value: Profile[K]) {
    setProfile(old=>({...old,[key]:value}));
  }
  async function nextStep() {
    setMessage("");
    if (step===0 && profile.name.trim().length<2) return setMessage("Please enter your name.");
    if (step===1 && ageFromDate(profile.dob)<18) return setMessage("WITH U is only for adults aged 18 and above. Enter a valid date of birth.");
    if (step===2 && !profile.gender) return setMessage("Please choose your gender.");
    if (step===3 && (!profile.country.trim() || !profile.city.trim())) return setMessage("Please add your country and city.");
    if (step===7 && profile.photoUrls.length<3) return setMessage("Please add at least 3 photos before continuing.");
    if (step===8 && profile.intentions.length===0) return setMessage("Choose at least one kind of connection.");
    setBusy(true);
    try {
      const next = {...profile};
      if (step===steps.length-1) {
        await setDoc(doc(db,"users",user!.uid),{
          ...next,uid:user!.uid,email:user!.email,age:ageFromDate(next.dob),
          profileComplete:true,discoverable:false,onboardingStep:steps.length,
          profileUpdatedAt:serverTimestamp()
        },{merge:true});
        setProfile({...next,profileComplete:true});
      } else await persist(next,step+1);
    } catch(error) { setMessage(errorMessage(error)); }
    finally { setBusy(false); }
  }
  async function uploadPhotos() {
    if (!user) return;
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) { setMessage("Allow photo library access to add profile photos."); return; }
    const picker = await ImagePicker.launchImageLibraryAsync({
      mediaTypes:["images"],allowsMultipleSelection:true,selectionLimit:6,
      quality:0.82
    });
    if (picker.canceled) return;
    setPhotoBusy(true); setMessage("");
    try {
      const uploadedUrls = [...profile.photoUrls];
      const remaining = 6-uploadedUrls.length;
      for (const asset of picker.assets.slice(0,remaining)) {
        const token = await user.getIdToken(true);
        const form = new FormData();
        form.append("file",{
          uri:asset.uri,
          name:asset.fileName || "with-u-photo.jpg",
          type:asset.mimeType || "image/jpeg"
        } as any);
        const response = await fetch(SUPABASE_URL+"/functions/v1/upload-profile-photo",{
          method:"POST",
          headers:{Authorization:"Bearer "+token,apikey:SUPABASE_PUBLIC_KEY},
          body:form
        });
        const result = await response.json();
        if (!response.ok || !result.publicUrl) throw new Error(result.error || "Photo upload failed.");
        uploadedUrls.push(result.publicUrl);
        setProfile(old=>({...old,photoUrls:[...uploadedUrls]}));
        await setDoc(doc(db,"users",user.uid),{
          photoUrls:[...uploadedUrls],
          mainPhotoUrl:profile.mainPhotoUrl || uploadedUrls[0],
          profileUpdatedAt:serverTimestamp()
        },{merge:true});
      }
    } catch(error:any) { setMessage(error.message || "Could not upload photos."); }
    finally { setPhotoBusy(false); }
  }


  function photoStoragePath(publicUrl:string) {
    const parsed = new URL(publicUrl);
    const prefix = "/storage/v1/object/public/profile-photos/";
    if (parsed.hostname !== "hbmpbmywwapozrmwsvle.supabase.co" || !parsed.pathname.includes(prefix)) {
      throw new Error("This photo does not belong to your WITH U storage.");
    }
    const path = decodeURIComponent(parsed.pathname.slice(parsed.pathname.indexOf(prefix)+prefix.length));
    if (!user || !path.startsWith(user.uid + "/") || path.includes("..")) {
      throw new Error("You can only remove your own photos.");
    }
    return path;
  }

  async function deletePhoto(publicUrl:string) {
    if (!user) return;
    if (profile.photoUrls.length <= 3) {
      Alert.alert("Keep at least 3 photos","WITH U requires at least 3 photos for a complete profile. Add another photo before removing this one.");
      return;
    }
    Alert.alert("Delete this photo?","This photo will be permanently removed from your profile.",[
      {text:"Cancel",style:"cancel"},
      {text:"Delete",style:"destructive",onPress:async()=>{
        setPhotoBusy(true);
        try {
          // Hide the profile before removing a photo so Discover never serves a broken image.
          if (discoverPublished) {
            await callApi("discover-profiles",{action:"unpublish"});
            setDiscoverPublished(false);
          }
          const path = photoStoragePath(publicUrl);
          const token = await user.getIdToken(true);
          const response = await fetch(SUPABASE_URL+"/functions/v1/upload-profile-photo",{
            method:"POST",
            headers:{Authorization:"Bearer "+token,apikey:SUPABASE_PUBLIC_KEY,"Content-Type":"application/json"},
            body:JSON.stringify({action:"delete",path})
          });
          const result = await response.json();
          if (!response.ok || !result.deleted) throw new Error(result.error || "Could not delete photo.");
          const photoUrls = profile.photoUrls.filter(url=>url!==publicUrl);
          const mainPhotoUrl = photoUrls.includes(profile.mainPhotoUrl) ? profile.mainPhotoUrl : photoUrls[0] || "";
          const stillComplete = photoUrls.length >= 3;
          const next = {...profile,photoUrls,mainPhotoUrl,profileComplete:stillComplete,discoverable:false,onboardingStep:stillComplete?profile.onboardingStep:7};
          await setDoc(doc(db,"users",user.uid),{photoUrls,mainPhotoUrl,profileComplete:stillComplete,discoverable:false,onboardingStep:next.onboardingStep,profileUpdatedAt:serverTimestamp()},{merge:true});
          setProfile(next);
          if (!stillComplete) setStep(7);
          Alert.alert("Photo deleted",stillComplete?"Your profile is now hidden from Discover. You can review it and publish again.":"Add another photo to complete your profile again.");
        } catch(error:any) { Alert.alert("Could not delete photo",error.message || "Please try again."); }
        finally { setPhotoBusy(false); }
      }}
    ]);
  }

  async function permanentlyDeleteAccount() {
    if (!user || !user.email) return;
    if (!deletePassword) { Alert.alert("Password required","Enter your current password to confirm account deletion."); return; }
    setMemberBusy(true);
    try {
      const credential = EmailAuthProvider.credential(user.email,deletePassword);
      await reauthenticateWithCredential(user,credential);
      await callApi("delete-account",{action:"delete"});
      await deleteDoc(doc(db,"users",user.uid));
      await deleteUser(user);
      setDeletePassword("");
      setShowDeleteConfirm(false);
      Alert.alert("Account deleted","Your WITH U account and associated profile data have been deleted.");
    } catch(error:any) {
      const msg = error?.code==="auth/wrong-password" || error?.code==="auth/invalid-credential"
        ? "The password is incorrect. Please try again."
        : error?.code==="auth/requires-recent-login"
        ? "Please log out, log in again, then retry account deletion."
        : error?.message || "Account deletion failed. Please try again.";
      Alert.alert("Could not delete account",msg);
    } finally { setMemberBusy(false); }
  }

  async function callApi(functionName:string,payload:any) {
    if (!user) throw new Error("Please log in again.");
    const token = await user.getIdToken(true);
    const response = await fetch(SUPABASE_URL+"/functions/v1/"+functionName,{
      method:"POST",
      headers:{Authorization:"Bearer "+token,apikey:SUPABASE_PUBLIC_KEY,"Content-Type":"application/json"},
      body:JSON.stringify(payload)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not complete this action.");
    return result;
  }

  async function loadDiscover() {
    const result = await callApi("discover-profiles",{action:"list"});
    setDiscoverProfiles(Array.isArray(result.profiles)?result.profiles:[]);
    setDiscoverPublished(!!result.published);
  }
  async function loadMatches() {
    const result = await callApi("with-u-matching",{action:"matches"});
    setMatches(Array.isArray(result.matches)?result.matches:[]);
  }
  async function publishProfile() {
    setMemberBusy(true);
    try {
      await callApi("discover-profiles",{action:"publish",profile});
      setDiscoverPublished(true);
      setMemberTab("discover");
      await loadDiscover();
    } catch(error:any) { Alert.alert("Could not publish profile",error.message || "Please try again."); }
    finally { setMemberBusy(false); }
  }
  async function unpublishProfile() {
    setMemberBusy(true);
    try {
      await callApi("discover-profiles",{action:"unpublish"});
      setDiscoverPublished(false);
      setMemberTab("home");
      setDiscoverProfiles([]);
    } catch(error:any) { Alert.alert("Could not hide profile",error.message || "Please try again."); }
    finally { setMemberBusy(false); }
  }
  async function decideProfile(action:"like"|"pass",targetId:string) {
    setMemberBusy(true);
    try {
      const result = await callApi("with-u-matching",{action,target_id:targetId});
      if (result.matched) Alert.alert("It's a match!","You both liked each other. You can now start a conversation.");
      await Promise.all([loadDiscover(),loadMatches()]);
    } catch(error:any) { Alert.alert("Action failed",error.message || "Please try again."); }
    finally { setMemberBusy(false); }
  }
  async function openChat(match:any) {
    setSelectedMatch(match);
    setMemberTab("chat");
    setMemberBusy(true);
    try {
      const result = await callApi("with-u-matching",{action:"messages",match_id:match.id});
      setMessages(Array.isArray(result.messages)?result.messages:[]);
    } catch(error:any) { Alert.alert("Could not open chat",error.message || "Please try again."); }
    finally { setMemberBusy(false); }
  }
  async function refreshChat() {
    if (!selectedMatch) return;
    setMemberBusy(true);
    try {
      const result = await callApi("with-u-matching",{action:"messages",match_id:selectedMatch.id});
      setMessages(Array.isArray(result.messages)?result.messages:[]);
    } catch(error:any) { Alert.alert("Could not refresh messages",error.message || "Please try again."); }
    finally { setMemberBusy(false); }
  }
  async function startEditingProfile() {
    setMemberBusy(true);
    try {
      if (discoverPublished) await callApi("discover-profiles",{action:"unpublish"});
      await setDoc(doc(db,"users",user!.uid),{
        profileComplete:false,discoverable:false,onboardingStep:0,
        profileUpdatedAt:serverTimestamp()
      },{merge:true});
      setDiscoverPublished(false);
      setMemberTab("home");
      setStep(0);
      patch("profileComplete",false);
    } catch(error:any) { Alert.alert("Could not edit profile",error.message || "Please try again."); }
    finally { setMemberBusy(false); }
  }

  async function sendChatMessage() {
    const message = draftMessage.trim();
    if (!message || !selectedMatch) return;
    setMemberBusy(true);
    try {
      const result = await callApi("with-u-matching",{action:"send_message",match_id:selectedMatch.id,message});
      setMessages(old=>[...old,result.message]);
      setDraftMessage("");
    } catch(error:any) { Alert.alert("Message not sent",error.message || "Please try again."); }
    finally { setMemberBusy(false); }
  }
  function confirmBlock(targetId:string) {
    Alert.alert("Block this member?","They will disappear from Discover and your active match will be removed.",[
      {text:"Cancel",style:"cancel"},
      {text:"Block",style:"destructive",onPress:async()=>{
        setMemberBusy(true);
        try { await callApi("with-u-matching",{action:"block",target_id:targetId}); await Promise.all([loadDiscover(),loadMatches()]); }
        catch(error:any) { Alert.alert("Could not block member",error.message || "Please try again."); }
        finally { setMemberBusy(false); }
      }}
    ]);
  }
  async function submitReport(targetId:string) {
    if (reportReason.trim().length<3) { Alert.alert("Add a reason","Please write at least a few words."); return; }
    setMemberBusy(true);
    try {
      await callApi("with-u-matching",{action:"report",target_id:targetId,reason:reportReason.trim()});
      setReportingId(""); setReportReason("");
      Alert.alert("Report submitted","Thank you. Our safety team can review this report.");
    } catch(error:any) { Alert.alert("Could not submit report",error.message || "Please try again."); }
    finally { setMemberBusy(false); }
  }

  useEffect(()=>{
    if (user && verified && profile.profileComplete) {
      loadDiscover().catch(()=>{});
      loadMatches().catch(()=>{});
    }
  },[user?.uid,verified,profile.profileComplete]);

  if (loading) return <SafeAreaView style={styles.center}><ActivityIndicator size="large" color="#C84D79"/><Text style={styles.muted}>Opening WITH U…</Text></SafeAreaView>;

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content"/>
      <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==="ios"?"padding":undefined}>
        <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
          <View style={styles.brandRow}>
            <Image source={{uri:"https://raw.githubusercontent.com/chauhan504-oss/WITH-U/main/with-u-icon.jpg"}} style={styles.logo} resizeMode="contain"/>
            <Text style={styles.brand}>WITH <Text style={styles.brandAccent}>U</Text></Text>
            {user ? <TouchableOpacity onPress={()=>signOut(auth)}><Text style={styles.logout}>Log out</Text></TouchableOpacity>:null}
          </View>

          {!user ? (showSamples ? <SampleProfiles onBack={()=>setShowSamples(false)}/> : (
            <View style={styles.content}>
              <Text style={styles.kicker}>MEET · TALK · CONNECT</Text>
              <Text style={styles.title}>{mode==="welcome"?"Your people.\nYour kind of connection.":mode==="signup"?"Create your account":"Welcome back"}</Text>
              <Text style={styles.body}>{mode==="welcome"?"Friendship, dating and meaningful connections — all start with a hello.":mode==="signup"?"Start with your email. After verification, we will build your profile one step at a time.":"Log in to continue your WITH U journey."}</Text>
              {mode!=="welcome" ? <>
                <Text style={styles.label}>Email address</Text>
                <TextInput value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} style={styles.input}/>
                <Text style={styles.label}>Password</Text>
                <TextInput value={password} onChangeText={setPassword} placeholder="At least 8 characters" secureTextEntry style={styles.input}/>
                <PrimaryButton title={mode==="signup"?"Create account":"Log in"} onPress={mode==="signup"?createAccount:login} disabled={busy}/>
                <TouchableOpacity onPress={()=>{setMode(mode==="signup"?"login":"signup");setMessage("");}} style={styles.switch}><Text style={styles.switchText}>{mode==="signup"?"Already have an account? Log in":"New to WITH U? Create an account"}</Text></TouchableOpacity>
              </>:<>
                <PrimaryButton title="Create account" onPress={()=>setMode("signup")}/>
                <SecondaryButton title="Log in" onPress={()=>setMode("login")}/>
              </>}
              <Text style={styles.ageNote}>A welcoming space for adults aged 18+</Text>
              <TouchableOpacity onPress={()=>setShowSamples(true)} style={styles.switch}><Text style={styles.switchText}>Preview 10 sample profiles</Text></TouchableOpacity>
              {!!message && <Text style={styles.message}>{message}</Text>}
            </View>
          )) : !verified ? (
            <View style={styles.content}>
              <Text style={styles.kicker}>ONE QUICK SECURITY STEP</Text>
              <Text style={styles.title}>Verify your email</Text>
              <Text style={styles.body}>We sent a verification link to {user.email}. Open that email, tap the link, then return to WITH U.</Text>
              <PrimaryButton title="I've verified my email" onPress={checkVerification} disabled={busy}/>
              <SecondaryButton title="Resend verification email" onPress={resendVerification} disabled={busy}/>
              <TouchableOpacity onPress={()=>signOut(auth)} style={styles.switch}><Text style={styles.switchText}>Use another account</Text></TouchableOpacity>
              {!!message && <Text style={styles.message}>{message}</Text>}
            </View>
          ) : profile.profileComplete ? (
            <View style={styles.content}>
              {memberTab==="home" ? <>
                <Text style={styles.kicker}>YOUR WITH U SPACE</Text>
                <Text style={styles.title}>You're all set, {profile.name}!</Text>
                <Text style={styles.body}>Your profile is complete. You choose when to appear to other members. Your profile stays private until you turn on Discover.</Text>
                <View style={styles.completion}><Text style={styles.completionIcon}>✓</Text><Text style={styles.completionText}>Profile complete</Text></View>
                {discoverPublished ? <>
                  <PrimaryButton title="Open Discover" onPress={()=>setMemberTab("discover")}/>
                  <SecondaryButton title="Your Matches" onPress={async()=>{setMemberTab("matches");await loadMatches();}}/>
                  <SecondaryButton title="Hide my profile from Discover" onPress={unpublishProfile} disabled={memberBusy}/>
                </> : <PrimaryButton title={memberBusy?"Publishing…":"Start discovering"} onPress={publishProfile} disabled={memberBusy}/>}
                <SecondaryButton title="Edit my profile" onPress={startEditingProfile} disabled={memberBusy}/>
                <SecondaryButton title={showPhotoSettings?"Close photo settings":"Manage my photos"} onPress={()=>setShowPhotoSettings(v=>!v)} disabled={memberBusy}/>
                {showPhotoSettings ? <>
                  <Text style={styles.helper}>Your photos are private until you turn on Discover. Removing a photo hides your profile so you can review it before publishing again.</Text>
                  <View style={styles.photoGrid}>{profile.photoUrls.map((url,index)=><View key={url+index} style={styles.photoManageItem}>
                    <Image source={{uri:url}} style={styles.photoThumb}/>
                    <TouchableOpacity onPress={()=>deletePhoto(url)} disabled={photoBusy} style={styles.photoRemove}><Text style={styles.photoRemoveText}>Remove</Text></TouchableOpacity>
                  </View>)}</View>
                  <SecondaryButton title={photoBusy?"Working…":"Add more photos"} onPress={uploadPhotos} disabled={photoBusy || profile.photoUrls.length>=6}/>
                </>:null}
                <SecondaryButton title="Safety & privacy" onPress={()=>Alert.alert("Your privacy controls","Your profile is private until you choose Start discovering. You can hide it at any time. Blocked members cannot view your profile or contact you.")}/>
                <SecondaryButton title="Delete my account" onPress={()=>setShowDeleteConfirm(v=>!v)} disabled={memberBusy}/>
                {showDeleteConfirm ? <>
                  <Text style={styles.helper}>This permanently deletes your WITH U profile, photos, matches, messages, likes, blocks and reports. This cannot be undone. Enter your current password to confirm.</Text>
                  <TextInput value={deletePassword} onChangeText={setDeletePassword} placeholder="Current password" secureTextEntry style={styles.input}/>
                  <PrimaryButton title={memberBusy?"Deleting…":"Permanently delete account"} onPress={permanentlyDeleteAccount} disabled={memberBusy || !deletePassword}/>
                  <SecondaryButton title="Cancel" onPress={()=>{setShowDeleteConfirm(false);setDeletePassword("");}} disabled={memberBusy}/>
                </>:null}
              </> : memberTab==="discover" ? <>
                <Text style={styles.kicker}>MEET PEOPLE · YOUR CHOICE</Text>
                <Text style={styles.title}>Discover</Text>
                <SecondaryButton title="Back to my space" onPress={()=>setMemberTab("home")}/>
                {!discoverPublished ? <Text style={styles.helper}>Turn on Discover from your home screen to view members.</Text> : discoverProfiles.length===0 ? <Text style={styles.body}>No new profiles right now. Check again later.</Text> : discoverProfiles.map(p=><View key={p.user_id} style={styles.memberCard}>
                  {p.main_photo_url ? <Image source={{uri:p.main_photo_url}} style={styles.memberPhoto}/> : <View style={styles.memberPhotoFallback}><Text style={styles.memberPhotoLetter}>U</Text></View>}
                  <Text style={styles.memberName}>{p.display_name}, {p.age}</Text>
                  <Text style={styles.memberMeta}>{p.city}, {p.country}</Text>
                  <Text style={styles.memberBio}>{p.bio}</Text>
                  <Text style={styles.memberTags}>{(p.interests||[]).join(" · ")}</Text>
                  <Text style={styles.memberMeta}>{(p.intentions||[]).join(" / ")}</Text>
                  <View style={styles.navRow}>
                    <View style={{flex:1}}><SecondaryButton title="Pass" onPress={()=>decideProfile("pass",p.user_id)} disabled={memberBusy}/></View>
                    <View style={{flex:1}}><PrimaryButton title="Like ♥" onPress={()=>decideProfile("like",p.user_id)} disabled={memberBusy}/></View>
                  </View>
                  <View style={styles.navRow}>
                    <View style={{flex:1}}><SecondaryButton title="Block" onPress={()=>confirmBlock(p.user_id)} disabled={memberBusy}/></View>
                    <View style={{flex:1}}><SecondaryButton title={reportingId===p.user_id?"Cancel report":"Report"} onPress={()=>{setReportingId(reportingId===p.user_id?"":p.user_id);setReportReason("");}} disabled={memberBusy}/></View>
                  </View>
                  {reportingId===p.user_id ? <>
                    <TextInput value={reportReason} onChangeText={setReportReason} placeholder="Why are you reporting this profile?" style={styles.input} multiline maxLength={1000}/>
                    <PrimaryButton title="Submit report" onPress={()=>submitReport(p.user_id)} disabled={memberBusy}/>
                  </>:null}
                </View>)}
              </> : memberTab==="matches" ? <>
                <Text style={styles.kicker}>MUTUAL CONNECTIONS</Text>
                <Text style={styles.title}>Your Matches</Text>
                <SecondaryButton title="Back to my space" onPress={()=>setMemberTab("home")}/>
                {matches.length===0 ? <Text style={styles.body}>No mutual matches yet. Keep discovering and liking people you connect with.</Text> : matches.map(m=><TouchableOpacity key={m.id} style={styles.matchCard} onPress={()=>openChat(m)}>
                  {m.profile?.main_photo_url ? <Image source={{uri:m.profile.main_photo_url}} style={styles.matchPhoto}/> : <View style={styles.matchPhotoFallback}><Text style={styles.memberPhotoLetter}>U</Text></View>}
                  <View style={{flex:1}}><Text style={styles.memberName}>{m.profile?.display_name || "WITH U member"}</Text><Text style={styles.memberMeta}>{m.profile?.city || ""}{m.profile?.country ? ", "+m.profile.country : ""}</Text><Text style={styles.memberTags}>Open conversation →</Text></View>
                </TouchableOpacity>)}
              </> : <>
                <Text style={styles.kicker}>YOUR PRIVATE CONVERSATION</Text>
                <Text style={styles.title}>{selectedMatch?.profile?.display_name || "Chat"}</Text>
                <SecondaryButton title="Back to Matches" onPress={()=>setMemberTab("matches")}/>
                <SecondaryButton title={memberBusy?"Refreshing…":"Refresh messages"} onPress={refreshChat} disabled={memberBusy}/>
                <View style={styles.chatBox}>
                  <ScrollView style={{maxHeight:360}} contentContainerStyle={{gap:8}}>
                    {messages.map(m=><View key={String(m.id)} style={[styles.chatBubble,m.sender_id===user?.uid?styles.chatMine:styles.chatTheirs]}><Text style={styles.chatText}>{m.body}</Text></View>)}
                    {messages.length===0 ? <Text style={styles.helper}>Say hello and start your conversation.</Text>:null}
                  </ScrollView>
                </View>
                <TextInput value={draftMessage} onChangeText={setDraftMessage} placeholder="Write a message…" style={styles.input} maxLength={2000}/>
                <PrimaryButton title={memberBusy?"Sending…":"Send message"} onPress={sendChatMessage} disabled={memberBusy || !draftMessage.trim()}/>
              </>}
              {!!message && <Text style={styles.message}>{message}</Text>}
            </View>
          ) : (
            <View style={styles.content}>
              <Text style={styles.kicker}>LET'S BUILD YOUR PROFILE · STEP {step+1} OF {steps.length}</Text>
              <View style={styles.progressTrack}><View style={[styles.progressFill,{width:progress+"%"}]}/></View>
              <Text style={styles.title}>{steps[step]}</Text>
              <Text style={styles.body}>A few details help people discover shared interests and genuine connections.</Text>

              {step===0 ? <><Text style={styles.label}>What should we call you?</Text><TextInput value={profile.name} onChangeText={v=>patch("name",v)} placeholder="Your display name" style={styles.input} maxLength={80}/></>:null}
              {step===1 ? <><Text style={styles.label}>Date of birth (YYYY-MM-DD)</Text><TextInput value={profile.dob} onChangeText={v=>patch("dob",v)} placeholder="1998-05-21" style={styles.input} autoCapitalize="none"/><Text style={styles.helper}>You must be at least 18 years old to use WITH U. Your full date of birth is not shown on your public profile.</Text></>:null}
              {step===2 ? <ChoiceList values={["Woman","Man","Non-binary","Prefer not to say"]} selected={[profile.gender]} onToggle={v=>patch("gender",v)}/>:null}
              {step===3 ? <><Text style={styles.label}>Country</Text><TextInput value={profile.country} onChangeText={v=>patch("country",v)} placeholder="Your country" style={styles.input}/><Text style={styles.label}>City</Text><TextInput value={profile.city} onChangeText={v=>patch("city",v)} placeholder="Your city" style={styles.input}/></>:null}
              {step===4 ? <><Text style={styles.label}>Select any that describe your lifestyle</Text><ChoiceList values={habitOptions} selected={profile.habits} onToggle={v=>patch("habits",toggle(profile.habits,v))}/></>:null}
              {step===5 ? <><Text style={styles.label}>What do you enjoy?</Text><ChoiceList values={interestOptions} selected={profile.interests} onToggle={v=>patch("interests",toggle(profile.interests,v))}/></>:null}
              {step===6 ? <><Text style={styles.label}>Write a short introduction</Text><TextInput value={profile.bio} onChangeText={v=>patch("bio",v)} placeholder="Tell people a little about yourself…" style={[styles.input,styles.textarea]} multiline maxLength={500}/><Text style={styles.helper}>{profile.bio.length}/500 characters</Text></>:null}
              {step===7 ? <><Text style={styles.label}>Add at least 3 clear photos</Text><Text style={styles.helper}>JPG, PNG or WebP. Up to 6 photos, maximum 5 MB each.</Text><View style={styles.photoGrid}>{profile.photoUrls.map((url,index)=><Image key={url+index} source={{uri:url}} style={styles.photoThumb}/>)}</View><SecondaryButton title={photoBusy?"Uploading…":"Choose photos"} onPress={uploadPhotos} disabled={photoBusy || profile.photoUrls.length>=6}/><Text style={styles.helper}>{profile.photoUrls.length} / 3 minimum photos added</Text></>:null}
              {step===8 ? <><Text style={styles.label}>What kind of connection are you open to?</Text><ChoiceList values={intentionOptions} selected={profile.intentions} onToggle={v=>patch("intentions",toggle(profile.intentions,v))}/></>:null}

              {!!message && <Text style={styles.message}>{message}</Text>}
              <View style={styles.navRow}>
                {step>0 ? <SecondaryButton title="Back" onPress={()=>setStep(step-1)} disabled={busy}/>:<View style={{flex:1}}/>}
                <View style={{flex:1}}><PrimaryButton title={step===8?"Complete profile":"Next"} onPress={nextStep} disabled={busy}/></View>
              </View>
              <TouchableOpacity onPress={()=>signOut(auth)} style={styles.switch}><Text style={styles.switchText}>Log out</Text></TouchableOpacity>
            </View>
          )}
          {!!message && !(!user || !verified || !profile.profileComplete) ? <Text style={styles.message}>{message}</Text>:null}
          <Text style={styles.footer}>WITH U · NEVER ALONE. ALWAYS CONNECTED.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const sampleProfiles = [
  {name:"Aarav",age:27,gender:"Man",city:"Kathmandu",country:"Nepal",bio:"Weekend hikes, good coffee and meaningful conversations.",interests:["Hiking","Travel","Photography"],intentions:["Friendship","Travel Companion"]},
  {name:"Sofia",age:25,gender:"Woman",city:"Lisbon",country:"Portugal",bio:"Love discovering little cafés, music and new cultures.",interests:["Music","Food","Culture"],intentions:["Friendship","Serious Relationship"]},
  {name:"Daniel",age:29,gender:"Man",city:"Nairobi",country:"Kenya",bio:"Fitness, football and exploring new places.",interests:["Fitness","Travel","Sports"],intentions:["Friendship","Activity Partner"]},
  {name:"Maya",age:24,gender:"Woman",city:"Pokhara",country:"Nepal",bio:"Nature lover who enjoys lakeside walks and books.",interests:["Reading","Nature","Travel"],intentions:["Friendship","Travel Companion"]},
  {name:"Lucas",age:28,gender:"Man",city:"São Paulo",country:"Brazil",bio:"Creative mind, movie nights and spontaneous trips.",interests:["Movies","Art","Travel"],intentions:["Friendship","Dating"]},
  {name:"Amara",age:26,gender:"Woman",city:"Accra",country:"Ghana",bio:"Language exchange, dancing and trying new food.",interests:["Dance","Food","Languages"],intentions:["Friendship","Language Exchange"]},
  {name:"Kenji",age:30,gender:"Man",city:"Osaka",country:"Japan",bio:"Tech enthusiast, street photography and ramen fan.",interests:["Technology","Photography","Food"],intentions:["Friendship","Activity Partner"]},
  {name:"Elena",age:27,gender:"Woman",city:"Barcelona",country:"Spain",bio:"Beach sunsets, art galleries and thoughtful chats.",interests:["Art","Culture","Music"],intentions:["Friendship","Serious Relationship"]},
  {name:"Noah",age:26,gender:"Man",city:"Melbourne",country:"Australia",bio:"Outdoor adventures, coffee and live music.",interests:["Hiking","Coffee","Music"],intentions:["Friendship","Travel Companion"]},
  {name:"Priya",age:28,gender:"Woman",city:"Delhi",country:"India",bio:"Dancing, cooking and learning about different cultures.",interests:["Cooking","Dance","Culture"],intentions:["Friendship","Dating"]}
];

function SampleProfiles({onBack}:{onBack:()=>void}) {
  return <View style={styles.content}>
    <Text style={styles.kicker}>APP PREVIEW · TEST DATA ONLY</Text>
    <Text style={styles.title}>10 sample profiles</Text>
    <Text style={styles.body}>These are fictional examples for interface testing. They are not real members and are never saved to the user database.</Text>
    <View style={styles.sampleNotice}><Text style={styles.sampleNoticeText}>DEMO ONLY · NOT REAL PEOPLE</Text></View>
    <ScrollView style={{maxHeight:560}} nestedScrollEnabled>
      {sampleProfiles.map((p,i)=><View key={p.name} style={styles.sampleCard}>
        <View style={styles.sampleAvatar}><Text style={styles.sampleInitial}>{p.name[0]}</Text></View>
        <View style={{flex:1}}>
          <Text style={styles.sampleName}>{p.name}, {p.age}</Text>
          <Text style={styles.sampleMeta}>{p.city}, {p.country} · {p.gender}</Text>
          <Text style={styles.sampleBio}>{p.bio}</Text>
          <Text style={styles.sampleTags}>{p.interests.join(" · ")}</Text>
          <Text style={styles.sampleIntent}>{p.intentions.join("  /  ")}</Text>
        </View>
      </View>)}
    </ScrollView>
    <SecondaryButton title="Back to welcome" onPress={onBack}/>
  </View>;
}

function toggle(items:string[],value:string) { return items.includes(value)?items.filter(item=>item!==value):[...items,value]; }
function PrimaryButton({title,onPress,disabled=false}:{title:string;onPress:()=>void;disabled?:boolean}) {
  return <TouchableOpacity onPress={onPress} disabled={disabled} style={[styles.primary,disabled&&styles.disabled]}><Text style={styles.primaryText}>{title}</Text></TouchableOpacity>;
}
function SecondaryButton({title,onPress,disabled=false}:{title:string;onPress:()=>void;disabled?:boolean}) {
  return <TouchableOpacity onPress={onPress} disabled={disabled} style={[styles.secondary,disabled&&styles.disabled]}><Text style={styles.secondaryText}>{title}</Text></TouchableOpacity>;
}
function ChoiceList({values,selected,onToggle}:{values:string[];selected:string[];onToggle:(value:string)=>void}) {
  return <View style={styles.choices}>{values.map(value=><TouchableOpacity key={value} onPress={()=>onToggle(value)} style={[styles.choice,selected.includes(value)&&styles.choiceSelected]}><Text style={[styles.choiceText,selected.includes(value)&&styles.choiceTextSelected]}>{selected.includes(value)?"✓  ":"＋  "}{value}</Text></TouchableOpacity>)}</View>;
}

const styles = StyleSheet.create({
  safe:{flex:1,backgroundColor:"#FFFFFF"},center:{flex:1,alignItems:"center",justifyContent:"center",gap:14,backgroundColor:"#fff"},
  page:{flexGrow:1,paddingHorizontal:24,paddingTop:18,paddingBottom:34},
  brandRow:{flexDirection:"row",alignItems:"center",gap:10,marginBottom:38},
  logo:{width:44,height:44,borderRadius:12},brand:{fontSize:21,fontWeight:"800",letterSpacing:1,color:"#172033"},brandAccent:{color:"#C84D79"},logout:{marginLeft:"auto",color:"#C84D79",fontWeight:"700"},
  content:{width:"100%",maxWidth:520,alignSelf:"center"},
  kicker:{fontSize:11,fontWeight:"800",letterSpacing:2,color:"#C84D79",marginBottom:14},
  title:{fontSize:34,lineHeight:41,fontWeight:"800",letterSpacing:-1,color:"#172033",marginBottom:12},
  body:{fontSize:15,lineHeight:23,color:"#697386",marginBottom:26},
  label:{fontSize:14,fontWeight:"700",color:"#263247",marginBottom:9,marginTop:12},
  input:{borderWidth:1,borderColor:"#E4E7ED",borderRadius:15,paddingHorizontal:16,paddingVertical:15,fontSize:16,color:"#172033",backgroundColor:"#FAFBFD",marginBottom:12},
  textarea:{minHeight:130,textAlignVertical:"top"},
  primary:{backgroundColor:"#C84D79",borderRadius:15,paddingVertical:16,paddingHorizontal:20,alignItems:"center",justifyContent:"center",marginTop:12},
  primaryText:{color:"#fff",fontSize:16,fontWeight:"800"},
  secondary:{backgroundColor:"#F7F0F3",borderRadius:15,paddingVertical:15,paddingHorizontal:20,alignItems:"center",justifyContent:"center",marginTop:10},
  secondaryText:{color:"#A33D65",fontSize:15,fontWeight:"800"},
  disabled:{opacity:0.55},
  switch:{alignItems:"center",padding:18},switchText:{fontSize:13,color:"#A33D65",fontWeight:"700"},
  ageNote:{textAlign:"center",marginTop:28,color:"#929BAA",fontSize:12},
  muted:{color:"#697386",marginTop:10},message:{backgroundColor:"#FFF3F6",color:"#A33D65",padding:13,borderRadius:12,lineHeight:20,marginTop:14,overflow:"hidden"},
  helper:{fontSize:12,lineHeight:18,color:"#8791A1",marginBottom:10},
  progressTrack:{height:6,backgroundColor:"#F1E6EB",borderRadius:9,overflow:"hidden",marginBottom:25},
  progressFill:{height:6,backgroundColor:"#C84D79",borderRadius:9},
  choices:{flexDirection:"row",flexWrap:"wrap",gap:9,marginTop:8,marginBottom:12},
  choice:{borderWidth:1,borderColor:"#E5E7ED",backgroundColor:"#FAFBFD",borderRadius:22,paddingVertical:11,paddingHorizontal:14},
  choiceSelected:{backgroundColor:"#FCECF2",borderColor:"#D77B9C"},
  choiceText:{color:"#4E596B",fontSize:13,fontWeight:"600"},choiceTextSelected:{color:"#A33D65",fontWeight:"800"},
  photoGrid:{flexDirection:"row",flexWrap:"wrap",gap:10,marginVertical:14},
  photoManageItem:{width:"30%",alignItems:"center"},photoRemove:{paddingVertical:7,paddingHorizontal:8,marginTop:4,backgroundColor:"#FFF0F3",borderRadius:8},photoRemoveText:{fontSize:11,fontWeight:"800",color:"#A33D65"},
  photoThumb:{width:"30%",aspectRatio:0.78,borderRadius:13,backgroundColor:"#F1F2F5"},
  navRow:{flexDirection:"row",gap:12,alignItems:"center",marginTop:12},
  completion:{backgroundColor:"#F0F8F4",borderRadius:16,padding:18,flexDirection:"row",alignItems:"center",gap:12,marginVertical:20},
  completionIcon:{width:32,height:32,textAlign:"center",textAlignVertical:"center",backgroundColor:"#D9F0E2",color:"#26764B",borderRadius:16,fontWeight:"900",fontSize:20,overflow:"hidden"},
  completionText:{fontSize:15,fontWeight:"800",color:"#26764B"},
  footer:{textAlign:"center",fontSize:10,letterSpacing:1.5,color:"#B3BAC5",marginTop:44},
  memberCard:{borderWidth:1,borderColor:"#ECEEF2",borderRadius:20,padding:15,marginTop:14,backgroundColor:"#FBFCFE"},
  memberPhoto:{width:"100%",height:300,borderRadius:15,backgroundColor:"#F1F2F5",marginBottom:12},
  memberPhotoFallback:{width:"100%",height:170,borderRadius:15,backgroundColor:"#FCECF2",alignItems:"center",justifyContent:"center",marginBottom:12},
  memberPhotoLetter:{fontSize:36,fontWeight:"900",color:"#A33D65"},
  memberName:{fontSize:20,fontWeight:"800",color:"#172033",marginTop:5},
  memberMeta:{fontSize:12,color:"#8791A1",marginTop:4},
  memberBio:{fontSize:14,lineHeight:21,color:"#4E596B",marginTop:10},
  memberTags:{fontSize:12,color:"#A33D65",fontWeight:"700",marginTop:8},
  matchCard:{flexDirection:"row",alignItems:"center",gap:13,borderWidth:1,borderColor:"#ECEEF2",borderRadius:16,padding:12,marginTop:10,backgroundColor:"#FBFCFE"},
  matchPhoto:{width:66,height:66,borderRadius:14,backgroundColor:"#F1F2F5"},
  matchPhotoFallback:{width:66,height:66,borderRadius:14,backgroundColor:"#FCECF2",alignItems:"center",justifyContent:"center"},
  chatBox:{borderWidth:1,borderColor:"#ECEEF2",borderRadius:16,padding:12,marginTop:14,marginBottom:12,backgroundColor:"#FBFCFE"},
  chatBubble:{maxWidth:"84%",padding:11,borderRadius:14},
  chatMine:{alignSelf:"flex-end",backgroundColor:"#FCECF2"},
  chatTheirs:{alignSelf:"flex-start",backgroundColor:"#EEF1F6"},
  chatText:{fontSize:14,lineHeight:20,color:"#263247"},
  sampleNotice:{backgroundColor:"#FFF3D8",padding:12,borderRadius:12,marginBottom:12,alignItems:"center"},sampleNoticeText:{fontSize:11,fontWeight:"900",letterSpacing:1,color:"#8A5A12"},sampleCard:{flexDirection:"row",gap:13,padding:14,borderWidth:1,borderColor:"#ECEEF2",borderRadius:16,marginBottom:11,backgroundColor:"#FBFCFE"},sampleAvatar:{width:52,height:52,borderRadius:26,backgroundColor:"#FCECF2",alignItems:"center",justifyContent:"center"},sampleInitial:{fontSize:23,fontWeight:"800",color:"#A33D65"},sampleName:{fontSize:16,fontWeight:"800",color:"#172033"},sampleMeta:{fontSize:12,color:"#8791A1",marginTop:2},sampleBio:{fontSize:13,color:"#4E596B",lineHeight:19,marginTop:7},sampleTags:{fontSize:12,color:"#A33D65",fontWeight:"700",marginTop:6},sampleIntent:{fontSize:11,color:"#8791A1",marginTop:4}
});
