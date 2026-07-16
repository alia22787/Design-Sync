import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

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
}

interface AppContextType {
  isLoading: boolean;
  isLoggedIn: boolean;
  user: User | null;
  profile: Profile | null;
  score: number;
  currentDecision: DecisionData | null;
  currentAnalysis: AnalysisResult | null;
  login: (user: User) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (profile: Profile) => Promise<void>;
  setCurrentDecision: (d: DecisionData) => void;
  setCurrentAnalysis: (a: AnalysisResult) => void;
}

const AppContext = createContext<AppContextType | null>(null);

function calculateScore(p: Profile): number {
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

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [currentDecision, setCurrentDecision] = useState<DecisionData | null>(null);
  const [currentAnalysis, setCurrentAnalysis] = useState<AnalysisResult | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [u, p] = await Promise.all([
          AsyncStorage.getItem('user'),
          AsyncStorage.getItem('profile'),
        ]);
        if (u) setUser(JSON.parse(u));
        if (p) setProfile(JSON.parse(p));
      } catch (_) {}
      setIsLoading(false);
    })();
  }, []);

  const login = useCallback(async (u: User) => {
    await AsyncStorage.setItem('user', JSON.stringify(u));
    setUser(u);
  }, []);

  const logout = useCallback(async () => {
    await AsyncStorage.multiRemove(['user', 'profile']);
    setUser(null);
    setProfile(null);
  }, []);

  const updateProfile = useCallback(async (p: Profile) => {
    await AsyncStorage.setItem('profile', JSON.stringify(p));
    setProfile(p);
  }, []);

  const score = profile ? calculateScore(profile) : 0;

  return (
    <AppContext.Provider
      value={{
        isLoading,
        isLoggedIn: !!user,
        user,
        profile,
        score,
        currentDecision,
        currentAnalysis,
        login,
        logout,
        updateProfile,
        setCurrentDecision,
        setCurrentAnalysis,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used within AppProvider');
  return ctx;
}
