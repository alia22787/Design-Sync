import React, {
  createContext, useContext, useState, useEffect,
  useCallback, useRef,
} from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { auth } from '@/config/firebase';
import {
  loginWithEmail as fbLogin,
  registerWithEmail as fbRegister,
  logout as fbLogout,
} from '@/services/auth.service';
import {
  subscribeToProfile,
  saveProfile,
  saveDecision as fbSaveDecision,
  deleteDecision as fbDeleteDecision,
  subscribeToDecisions,
  updateUserDocument,
  getUserDocument,
  StoredDecision,
} from '@/services/firestore.service';
import {
  uploadProfileImage as fbUploadImage,
} from '@/services/storage.service';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Profile {
  salary: number;
  extraIncome: number;
  expenses: number;
  commitments: number;
  savings: number;
  age: number;
  goal: string;
}

export interface User {
  name: string;
  email: string;
  photoURL: string | null;
}

export interface DecisionData {
  type: string;
  typeName: string;
  title: string;
  amount: number;
  downPayment: number;
  monthlyInstallment: number;
  expectedOutcome: string;
}

export interface AnalysisResult {
  riskLevel: 'low' | 'medium' | 'high';
  aiSummary: string;
  monthlyFlow: number;
  savingsRate: number;
  goalAchievementMonths: number;
  debtRatio: number;
  positives: string[];
  risks: string[];
  recommendations: { text: string; icon: string }[];
  confidenceScore?: number;
}

export { StoredDecision };

// ─── Score calculator ─────────────────────────────────────────────────────────

export function calculateScore(p: Profile): number {
  const income = p.salary + p.extraIncome;
  if (income === 0) return 50;
  const savingsRate = p.savings / income;
  const debtRatio = p.commitments / income;
  const cashFlow = income - p.expenses - p.commitments;

  let score = 45;
  if (savingsRate >= 0.3) score += 25;
  else if (savingsRate >= 0.2) score += 18;
  else if (savingsRate >= 0.1) score += 10;
  else if (savingsRate >= 0.05) score += 4;

  if (debtRatio <= 0.1) score += 15;
  else if (debtRatio <= 0.2) score += 10;
  else if (debtRatio <= 0.35) score += 5;

  if (cashFlow > 5000) score += 10;
  else if (cashFlow > 2000) score += 7;
  else if (cashFlow > 0) score += 3;

  if (p.goal) score += 5;
  return Math.min(100, Math.max(0, Math.round(score)));
}

// ─── Context type ─────────────────────────────────────────────────────────────

interface AppContextType {
  isLoading: boolean;
  isLoggedIn: boolean;
  firebaseUser: FirebaseUser | null;
  user: User | null;
  profile: Profile | null;
  score: number;
  decisions: StoredDecision[];
  currentDecision: DecisionData | null;
  currentAnalysis: AnalysisResult | null;

  // Auth
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;

  // Data
  updateProfile: (profile: Profile) => Promise<void>;
  saveDecision: (decision: DecisionData, analysis: AnalysisResult) => Promise<string>;
  deleteDecision: (id: string) => Promise<void>;
  uploadProfileImage: (uri: string) => Promise<void>;

  // Ephemeral (form → result → simulation flow)
  setCurrentDecision: (d: DecisionData) => void;
  setCurrentAnalysis: (a: AnalysisResult) => void;
}

const AppContext = createContext<AppContextType | null>(null);

// ─── Provider ─────────────────────────────────────────────────────────────────

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [decisions, setDecisions] = useState<StoredDecision[]>([]);
  const [currentDecision, setCurrentDecision] = useState<DecisionData | null>(null);
  const [currentAnalysis, setCurrentAnalysis] = useState<AnalysisResult | null>(null);

  // Unsubscribe refs so we can clean them up
  const unsubProfileRef = useRef<(() => void) | null>(null);
  const unsubDecisionsRef = useRef<(() => void) | null>(null);

  // ── Wire up auth state listener ──────────────────────────────────────────
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);

      if (fbUser) {
        // Hydrate simplified user object
        setUser({
          name: fbUser.displayName ?? fbUser.email?.split('@')[0] ?? 'مستخدم',
          email: fbUser.email ?? '',
          photoURL: fbUser.photoURL ?? null,
        });

        // Ensure Firestore user doc exists (first login may not have it yet)
        const doc = await getUserDocument(fbUser.uid).catch(() => null);
        if (!doc) {
          // Defensive: create it if missing (e.g. re-install scenario)
          const { createUserDocument } = await import('@/services/firestore.service');
          await createUserDocument(fbUser.uid, {
            name: fbUser.displayName ?? 'مستخدم',
            email: fbUser.email ?? '',
            photoURL: fbUser.photoURL ?? undefined,
          }).catch(() => {});
        }

        // Real-time profile listener
        unsubProfileRef.current?.();
        unsubProfileRef.current = subscribeToProfile(fbUser.uid, setProfile);

        // Real-time decisions listener
        unsubDecisionsRef.current?.();
        unsubDecisionsRef.current = subscribeToDecisions(fbUser.uid, setDecisions);
      } else {
        // Logged out — clean up
        unsubProfileRef.current?.();
        unsubDecisionsRef.current?.();
        unsubProfileRef.current = null;
        unsubDecisionsRef.current = null;
        setUser(null);
        setProfile(null);
        setDecisions([]);
        setCurrentDecision(null);
        setCurrentAnalysis(null);
      }

      setIsLoading(false);
    });

    return unsub;
  }, []);

  // ── Auth operations ──────────────────────────────────────────────────────
  const loginWithEmail = useCallback(async (email: string, password: string) => {
    await fbLogin(email, password);
  }, []);

  const registerWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      await fbRegister(name, email, password);
    },
    [],
  );

  const logout = useCallback(async () => {
    await fbLogout();
  }, []);

  // ── Data operations ──────────────────────────────────────────────────────
  const updateProfile = useCallback(async (p: Profile) => {
    if (!firebaseUser) throw new Error('not authenticated');
    const score = calculateScore(p);
    await saveProfile(firebaseUser.uid, { ...p, score });
  }, [firebaseUser]);

  const saveDecision = useCallback(
    async (decision: DecisionData, analysis: AnalysisResult) => {
      if (!firebaseUser) throw new Error('not authenticated');
      return fbSaveDecision(firebaseUser.uid, decision, analysis);
    },
    [firebaseUser],
  );

  const deleteDecision = useCallback(async (id: string) => {
    if (!firebaseUser) throw new Error('not authenticated');
    await fbDeleteDecision(firebaseUser.uid, id);
  }, [firebaseUser]);

  const uploadProfileImage = useCallback(async (uri: string) => {
    if (!firebaseUser) throw new Error('not authenticated');
    const url = await fbUploadImage(firebaseUser.uid, uri);
    await updateUserDocument(firebaseUser.uid, { photoURL: url });
    setUser(prev => prev ? { ...prev, photoURL: url } : prev);
  }, [firebaseUser]);

  // ── Derived ──────────────────────────────────────────────────────────────
  const score = profile ? calculateScore(profile) : 0;

  return (
    <AppContext.Provider value={{
      isLoading,
      isLoggedIn: !!firebaseUser,
      firebaseUser,
      user,
      profile,
      score,
      decisions,
      currentDecision,
      currentAnalysis,
      loginWithEmail,
      registerWithEmail,
      logout,
      updateProfile,
      saveDecision,
      deleteDecision,
      uploadProfileImage,
      setCurrentDecision,
      setCurrentAnalysis,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used within AppProvider');
  return ctx;
}
