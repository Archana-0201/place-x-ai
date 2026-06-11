import { useState, useEffect } from "react";
import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  onSnapshot 
} from "firebase/firestore";
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  signOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile 
} from "firebase/auth";
import { db, auth, googleProvider, isFirebaseActive } from "../firebase";
import { 
  UserProfile, 
  StudyMaterial, 
  Summary, 
  Flashcard, 
  Quiz, 
  QuizAttempt, 
  LearningRecommendation 
} from "../types";

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const authUser = auth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: authUser?.uid || null,
      email: authUser?.email || null,
      emailVerified: authUser?.emailVerified || null,
      isAnonymous: authUser?.isAnonymous || null,
      tenantId: authUser?.tenantId || null,
      providerInfo: authUser?.providerData?.map((provider: any) => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error Detailed Details:", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function usePersistence() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [recommendations, setRecommendations] = useState<LearningRecommendation[]>([]);

  // 1. Auth Listener / Profile management
  useEffect(() => {
    if (!isFirebaseActive || !auth) {
      // Local fallback setup
      const localProfileTxt = localStorage.getItem("study_user_profile");
      if (localProfileTxt) {
        const profile = JSON.parse(localProfileTxt);
        if (
          profile.userId === "sandbox_student" ||
          profile.email === "guest@student.dev" ||
          profile.email === "student@aistudio.dev" ||
          profile.displayName === "Local Guest"
        ) {
          localStorage.removeItem("study_user_profile");
          setCurrentUser(null);
        } else {
          setCurrentUser(profile);
        }
      } else {
        setCurrentUser(null);
      }
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userDocRef = doc(db, "users", firebaseUser.uid);
        try {
          const userSnap = await getDoc(userDocRef);
          if (userSnap.exists()) {
            const data = userSnap.data() as UserProfile;
            setCurrentUser(data);
          } else {
            // New user registration
            const newUser: UserProfile = {
              userId: firebaseUser.uid,
              email: firebaseUser.email || "unknown@student.com",
              displayName: firebaseUser.displayName || "New Student",
              createdAt: new Date().toISOString(),
              learningPreferences: { pace: "medium", style: "interactive", interests: "" },
              streakCount: 1,
              lastActiveAt: new Date().toISOString(),
            };
            await setDoc(userDocRef, newUser);
            setCurrentUser(newUser);
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
        }
      } else {
        // Fallback to local profile instead of auto-logging in guest
        const localProfileTxt = localStorage.getItem("study_user_profile");
        if (localProfileTxt) {
          const profile = JSON.parse(localProfileTxt);
          if (
            profile.userId === "sandbox_student" ||
            profile.email === "guest@student.dev" ||
            profile.email === "student@aistudio.dev" ||
            profile.displayName === "Local Guest"
          ) {
            localStorage.removeItem("study_user_profile");
            setCurrentUser(null);
          } else {
            setCurrentUser(profile);
          }
        } else {
          setCurrentUser(null);
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // 2. Fetch study records
  useEffect(() => {
    if (!currentUser) {
      setMaterials([]);
      setAttempts([]);
      setRecommendations([]);
      return;
    }

    const isDbActive = !!(isFirebaseActive && auth?.currentUser && currentUser.userId === auth.currentUser.uid);

    if (!isDbActive) {
      // Fetch from backend storage endpoints with localStorage fallback
      const loadLocalData = async () => {
        try {
          const [matsRes, attsRes, recsRes] = await Promise.all([
            fetch(`/api/storage/${currentUser.userId}/materials_${currentUser.userId}`),
            fetch(`/api/storage/${currentUser.userId}/attempts_${currentUser.userId}`),
            fetch(`/api/storage/${currentUser.userId}/recs_${currentUser.userId}`)
          ]);

          const localMaterials = matsRes.ok ? await matsRes.json() : [];
          const localAttempts = attsRes.ok ? await attsRes.json() : [];
          const localRecommendations = recsRes.ok ? await recsRes.json() : [];

          setMaterials(Array.isArray(localMaterials) ? localMaterials : []);
          setAttempts(Array.isArray(localAttempts) ? localAttempts : []);
          setRecommendations(Array.isArray(localRecommendations) ? localRecommendations : []);
        } catch (err) {
          console.error("Failed to load local backup data from server:", err);
          const localMaterials = JSON.parse(localStorage.getItem(`materials_${currentUser.userId}`) || "[]");
          const localAttempts = JSON.parse(localStorage.getItem(`attempts_${currentUser.userId}`) || "[]");
          const localRecommendations = JSON.parse(localStorage.getItem(`recs_${currentUser.userId}`) || "[]");
          setMaterials(localMaterials);
          setAttempts(localAttempts);
          setRecommendations(localRecommendations);
        }
      };
      loadLocalData();
      return;
    }

    // Active Firestore listeners - only attach if authenticated and matching
    const matsPath = `users/${currentUser.userId}/materials`;
    const matsQuery = collection(db, "users", currentUser.userId, "materials");
    const unsubscribeMats = onSnapshot(matsQuery, (snapshot) => {
      const items: StudyMaterial[] = [];
      snapshot.forEach((doc) => items.push(doc.data() as StudyMaterial));
      setMaterials(items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, matsPath);
    });

    const attemptsPath = `users/${currentUser.userId}/quizAttempts`;
    const attemptsQuery = collection(db, "users", currentUser.userId, "quizAttempts");
    const unsubscribeAttempts = onSnapshot(attemptsQuery, (snapshot) => {
      const items: QuizAttempt[] = [];
      snapshot.forEach((doc) => items.push(doc.data() as QuizAttempt));
      setAttempts(items.sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, attemptsPath);
    });

    const recsPath = `users/${currentUser.userId}/recommendations`;
    const recsQuery = collection(db, "users", currentUser.userId, "recommendations");
    const unsubscribeRecs = onSnapshot(recsQuery, (snapshot) => {
      const items: LearningRecommendation[] = [];
      snapshot.forEach((doc) => items.push(doc.data() as LearningRecommendation));
      setRecommendations(items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, recsPath);
    });

    return () => {
      unsubscribeMats();
      unsubscribeAttempts();
      unsubscribeRecs();
    };
  }, [currentUser?.userId, isFirebaseActive]);

  // Auth functions
  const loginWithGoogle = async () => {
    if (!isFirebaseActive || !auth || !googleProvider) {
      console.log("Firebase not enabled. Sign in is simulated.");
      return;
    }
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error("Popup Sign-In Error:", err);
    }
  };

  const loginWithEmail = async (
    email: string, 
    password?: string, 
    displayName?: string
  ): Promise<{ success: boolean; error?: string; mode: "firebase" | "offline" }> => {
    let finalDisplayName = displayName || "";
    if (!finalDisplayName) {
      const prefix = email.split("@")[0];
      const nameParts = prefix.split(/[._\d-+]/);
      const firstName = nameParts[0];
      finalDisplayName = firstName.charAt(0).toUpperCase() + firstName.slice(1);
    }

    if (isFirebaseActive && auth) {
      const pwd = password || "study_student_pwd";
      try {
        let userCredential;
        try {
          userCredential = await signInWithEmailAndPassword(auth, email, pwd);
        } catch (signInErr: any) {
          if (
            signInErr.code === "auth/user-not-found" || 
            signInErr.code === "auth/invalid-credential" || 
            signInErr.code === "auth/invalid-email" || 
            signInErr.code === "auth/cannot-find-user"
          ) {
            userCredential = await createUserWithEmailAndPassword(auth, email, pwd);
            if (userCredential.user) {
              await updateProfile(userCredential.user, { displayName: finalDisplayName });
            }
          } else {
            throw signInErr;
          }
        }
        
        if (userCredential && userCredential.user) {
          const userDocRef = doc(db, "users", userCredential.user.uid);
          const newUser: UserProfile = {
            userId: userCredential.user.uid,
            email: userCredential.user.email || email,
            displayName: finalDisplayName,
            createdAt: new Date().toISOString(),
            learningPreferences: { pace: "medium", style: "interactive", interests: "" },
            streakCount: 1,
            lastActiveAt: new Date().toISOString(),
          };
          await setDoc(userDocRef, newUser, { merge: true });
          setCurrentUser(newUser);
          return { success: true, mode: "firebase" };
        }
      } catch (err: any) {
        console.warn("Firebase Email Sign-In failed or not allowed. Falling back to local profile:", err.message);
      }
    }

    // Call custom backend API for login
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: password || "study_student_pwd" })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Authentication failed.");
      }

      const userData = await response.json() as UserProfile;
      localStorage.setItem("study_user_profile", JSON.stringify(userData));
      setCurrentUser(userData);
      return { success: true, mode: "offline" };
    } catch (err: any) {
      return { success: false, error: err.message || "Connection to backend auth service failed.", mode: "offline" };
    }
  };

  const registerWithEmail = async (
    email: string,
    password?: string,
    displayName?: string,
    learningPreferences?: UserProfile["learningPreferences"]
  ): Promise<{ success: boolean; error?: string }> => {
    let finalDisplayName = displayName || "";
    if (!finalDisplayName) {
      const prefix = email.split("@")[0];
      const nameParts = prefix.split(/[._\d-+]/);
      const firstName = nameParts[0];
      finalDisplayName = firstName.charAt(0).toUpperCase() + firstName.slice(1);
    }

    if (isFirebaseActive && auth) {
      const pwd = password || "study_student_pwd";
      try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, pwd);
        if (userCredential.user) {
          await updateProfile(userCredential.user, { displayName: finalDisplayName });
          const userDocRef = doc(db, "users", userCredential.user.uid);
          const newUser: UserProfile = {
            userId: userCredential.user.uid,
            email: userCredential.user.email || email,
            displayName: finalDisplayName,
            createdAt: new Date().toISOString(),
            learningPreferences: learningPreferences || { pace: "medium", style: "interactive", interests: "" },
            streakCount: 1,
            lastActiveAt: new Date().toISOString(),
          };
          await setDoc(userDocRef, newUser, { merge: true });
          setCurrentUser(newUser);
          return { success: true };
        }
      } catch (err: any) {
        console.warn("Firebase registration failed or not allowed. Falling back to local backend DB registry:", err.message);
      }
    }

    // Call custom backend API for register in offline mode
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password: password || "study_student_pwd",
          displayName: finalDisplayName,
          learningPreferences: learningPreferences || { pace: "medium", style: "interactive", interests: "" }
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Registration failed.");
      }

      const userData = await response.json() as UserProfile;
      localStorage.setItem("study_user_profile", JSON.stringify(userData));
      setCurrentUser(userData);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || "Connection to backend auth service failed." };
    }
  };

  const logout = async () => {
    if (!isFirebaseActive || !auth) {
      localStorage.removeItem("study_user_profile");
      setCurrentUser(null);
      return;
    }
    try {
      await signOut(auth);
      localStorage.removeItem("study_user_profile");
      setCurrentUser(null);
    } catch (err) {
      console.error("Sign-Out Error:", err);
    }
  };

  const updatePreferences = async (prefs: UserProfile["learningPreferences"]) => {
    if (!currentUser) return;
    const updated = { ...currentUser, learningPreferences: prefs, lastActiveAt: new Date().toISOString() };
    setCurrentUser(updated);

    const isDbActive = !!(isFirebaseActive && auth?.currentUser && currentUser.userId === auth.currentUser.uid);

    if (!isDbActive) {
      localStorage.setItem("study_user_profile", JSON.stringify(updated));
      return;
    }
    const path = `users/${currentUser.userId}`;
    try {
      await setDoc(doc(db, "users", currentUser.userId), updated, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  // Add / Manage materials, summaries, quizzes
  const addMaterial = async (
    title: string,
    content: string,
    fileData?: string,
    mimeType?: string
  ): Promise<StudyMaterial> => {
    const userId = currentUser?.userId || "sandbox_student";
    const materialId = "mat_" + Math.random().toString(36).substring(2, 11);
    const material: StudyMaterial = {
      materialId,
      userId,
      title,
      content,
      charCount: content.length,
      createdAt: new Date().toISOString(),
      fileData,
      mimeType,
    };

    const isDbActive = !!(isFirebaseActive && auth?.currentUser && userId === auth.currentUser.uid);

    if (!isDbActive) {
      let existing = [];
      try {
        const response = await fetch(`/api/storage/${userId}/materials_${userId}`);
        if (response.ok) {
          existing = await response.json();
        }
      } catch (err) {
        existing = JSON.parse(localStorage.getItem(`materials_${userId}`) || "[]");
      }

      const updated = [material, ...existing];
      
      try {
        await fetch(`/api/storage/${userId}/materials_${userId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updated)
        });
      } catch (err) {
        console.error("Failed to save materials to server storage:", err);
      }

      try {
        localStorage.setItem(`materials_${userId}`, JSON.stringify(updated));
      } catch (e) {
        console.warn("LocalStorage quota exceeded, skipped local backup:", e);
      }

      setMaterials(updated);
      return material;
    }

    const path = `users/${userId}/materials/${materialId}`;
    try {
      await setDoc(doc(db, "users", userId, "materials", materialId), material);
      return material;
    } catch (error) {
      console.warn("Firestore addMaterial failed, falling back to storage:", error);
      let existing = [];
      try {
        const response = await fetch(`/api/storage/${userId}/materials_${userId}`);
        if (response.ok) existing = await response.json();
      } catch (e) {
        existing = JSON.parse(localStorage.getItem(`materials_${userId}`) || "[]");
      }
      const updated = [material, ...existing];
      try {
        await fetch(`/api/storage/${userId}/materials_${userId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updated)
        });
      } catch (e) {}
      try {
        localStorage.setItem(`materials_${userId}`, JSON.stringify(updated));
      } catch (e) {
        console.warn("LocalStorage quota exceeded:", e);
      }
      setMaterials(updated);
      return material;
    }
  };

  const getMaterialSubCollection = async <T>(
    sub: "summaries" | "flashcards" | "quizzes",
    materialId: string
  ): Promise<T[]> => {
    const userId = currentUser?.userId || "sandbox_student";
    const isDbActive = !!(isFirebaseActive && auth?.currentUser && userId === auth.currentUser.uid);

    if (!isDbActive) {
      try {
        const response = await fetch(`/api/storage/${userId}/${sub}_${userId}_${materialId}`);
        if (response.ok) {
          return await response.json();
        }
      } catch (err) {
        console.error("Failed to load subcollection from backend storage:", err);
      }
      return JSON.parse(localStorage.getItem(`${sub}_${userId}_${materialId}`) || "[]");
    }

    const path = `users/${userId}/materials/${materialId}/${sub}`;
    try {
      const snap = await getDocs(collection(db, "users", userId, "materials", materialId, sub));
      const results: T[] = [];
      snap.forEach((d) => results.push(d.data() as T));
      return results;
    } catch (error) {
      console.warn("Firestore getMaterialSubCollection failed, falling back to storage:", error);
      try {
        const response = await fetch(`/api/storage/${userId}/${sub}_${userId}_${materialId}`);
        if (response.ok) return await response.json();
      } catch (e) {}
      return JSON.parse(localStorage.getItem(`${sub}_${userId}_${materialId}`) || "[]");
    }
  };

  const saveMaterialSubDocument = async (
    sub: "summaries" | "flashcards" | "quizzes",
    materialId: string,
    docId: string,
    payload: any
  ) => {
    const userId = currentUser?.userId || "sandbox_student";
    const isDbActive = !!(isFirebaseActive && auth?.currentUser && userId === auth.currentUser.uid);

    if (!isDbActive) {
      let current = [];
      try {
        const getRes = await fetch(`/api/storage/${userId}/${sub}_${userId}_${materialId}`);
        if (getRes.ok) {
          current = await getRes.json();
        }
      } catch (err) {
        current = JSON.parse(localStorage.getItem(`${sub}_${userId}_${materialId}`) || "[]");
      }

      if (sub === "summaries" || sub === "quizzes") {
        current = [payload];
      } else {
        current.push(payload);
      }

      try {
        await fetch(`/api/storage/${userId}/${sub}_${userId}_${materialId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(current)
        });
      } catch (err) {
        console.error("Failed to save to server storage:", err);
      }

      try {
        localStorage.setItem(`${sub}_${userId}_${materialId}`, JSON.stringify(current));
      } catch (e) {
        console.warn("LocalStorage quota exceeded, skipped local backup:", e);
      }
      return;
    }

    const path = `users/${userId}/materials/${materialId}/${sub}/${docId}`;
    try {
      await setDoc(doc(db, "users", userId, "materials", materialId, sub, docId), payload);
    } catch (error) {
      console.warn("Firestore saveMaterialSubDocument failed, falling back to storage:", error);
      let current = [];
      try {
        const response = await fetch(`/api/storage/${userId}/${sub}_${userId}_${materialId}`);
        if (response.ok) current = await response.json();
      } catch (e) {
        current = JSON.parse(localStorage.getItem(`${sub}_${userId}_${materialId}`) || "[]");
      }
      if (sub === "summaries" || sub === "quizzes") {
        current = [payload];
      } else {
        current.push(payload);
      }
      try {
        await fetch(`/api/storage/${userId}/${sub}_${userId}_${materialId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(current)
        });
      } catch (e) {}
      try {
        localStorage.setItem(`${sub}_${userId}_${materialId}`, JSON.stringify(current));
      } catch (e) {
        console.warn("LocalStorage quota exceeded:", e);
      }
    }
  };

  const saveAttempt = async (attempt: Omit<QuizAttempt, "attemptId" | "userId">) => {
    const userId = currentUser?.userId || "sandbox_student";
    const attemptId = "att_" + Math.random().toString(36).substring(2, 11);
    const fullAttempt: QuizAttempt = {
      ...attempt,
      attemptId,
      userId,
    };

    const isDbActive = !!(isFirebaseActive && auth?.currentUser && userId === auth.currentUser.uid);

    const saveLocal = async () => {
      let existing = [];
      try {
        const response = await fetch(`/api/storage/${userId}/attempts_${userId}`);
        if (response.ok) existing = await response.json();
      } catch (e) {
        existing = JSON.parse(localStorage.getItem(`attempts_${userId}`) || "[]");
      }
      const updated = [fullAttempt, ...existing];
      try {
        await fetch(`/api/storage/${userId}/attempts_${userId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updated)
        });
      } catch (e) {}
      try {
        localStorage.setItem(`attempts_${userId}`, JSON.stringify(updated));
      } catch (e) {
        console.warn("LocalStorage quota exceeded:", e);
      }
      setAttempts(updated);
    };

    if (!isDbActive) {
      await saveLocal();
      return;
    }

    const path = `users/${userId}/quizAttempts/${attemptId}`;
    try {
      await setDoc(doc(db, "users", userId, "quizAttempts", attemptId), fullAttempt);
    } catch (error) {
      console.warn("Firestore saveAttempt failed, falling back to storage:", error);
      await saveLocal();
    }
  };

  const saveRecommendation = async (rec: Omit<LearningRecommendation, "recId" | "userId">) => {
    const userId = currentUser?.userId || "sandbox_student";
    const recId = "rec_" + Math.random().toString(36).substring(2, 11);
    const fullRec: LearningRecommendation = {
      ...rec,
      recId,
      userId,
    };

    const isDbActive = !!(isFirebaseActive && auth?.currentUser && userId === auth.currentUser.uid);

    const saveLocal = async () => {
      let existing = [];
      try {
        const response = await fetch(`/api/storage/${userId}/recs_${userId}`);
        if (response.ok) existing = await response.json();
      } catch (e) {
        existing = JSON.parse(localStorage.getItem(`recs_${userId}`) || "[]");
      }
      const updated = [fullRec, ...existing];
      try {
        await fetch(`/api/storage/${userId}/recs_${userId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updated)
        });
      } catch (e) {}
      try {
        localStorage.setItem(`recs_${userId}`, JSON.stringify(updated));
      } catch (e) {
        console.warn("LocalStorage quota exceeded:", e);
      }
      setRecommendations(updated);
    };

    if (!isDbActive) {
      await saveLocal();
      return;
    }

    const path = `users/${userId}/recommendations/${recId}`;
    try {
      await setDoc(doc(db, "users", userId, "recommendations", recId), fullRec);
    } catch (error) {
      console.warn("Firestore saveRecommendation failed, falling back to storage:", error);
      await saveLocal();
    }
  };

  return {
    currentUser,
    loading,
    materials,
    attempts,
    recommendations,
    loginWithGoogle,
    loginWithEmail,
    registerWithEmail,
    logout,
    updatePreferences,
    addMaterial,
    getMaterialSubCollection,
    saveMaterialSubDocument,
    saveAttempt,
    saveRecommendation,
    isFirebaseActive,
  };
}
