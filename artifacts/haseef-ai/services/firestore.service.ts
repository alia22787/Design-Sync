import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  deleteDoc,
  collection,
  addDoc,
  query,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  Timestamp,
  DocumentData,
  QuerySnapshot,
  writeBatch,
  getDocs,
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import { Profile, DecisionData, AnalysisResult } from '@/context/AppContext';

// ─── User ────────────────────────────────────────────────────────────────────

export async function createUserDocument(
  uid: string,
  data: { name: string; email: string; photoURL?: string },
) {
  await setDoc(doc(db, 'users', uid), {
    uid,
    name: data.name,
    email: data.email,
    photoURL: data.photoURL ?? null,
    score: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function getUserDocument(uid: string) {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? snap.data() : null;
}

export function subscribeToUser(uid: string, cb: (data: DocumentData | null) => void) {
  return onSnapshot(doc(db, 'users', uid), snap => {
    cb(snap.exists() ? snap.data() : null);
  });
}

export async function updateUserDocument(uid: string, data: Partial<{ name: string; photoURL: string; score: number }>) {
  await updateDoc(doc(db, 'users', uid), { ...data, updatedAt: serverTimestamp() });
}

// ─── Profile ──────────────────────────────────────────────────────────────────

export async function saveProfile(uid: string, profile: Profile & { score: number }) {
  await setDoc(
    doc(db, 'users', uid, 'profile', 'main'),
    { ...profile, updatedAt: serverTimestamp() },
    { merge: true },
  );
  // Keep score in user doc too for quick reads
  await updateDoc(doc(db, 'users', uid), { score: profile.score, updatedAt: serverTimestamp() });
  // Append to score history
  await addDoc(collection(db, 'users', uid, 'scoreHistory'), {
    score: profile.score,
    date: serverTimestamp(),
  });
}

export function subscribeToProfile(uid: string, cb: (p: Profile | null) => void) {
  return onSnapshot(doc(db, 'users', uid, 'profile', 'main'), snap => {
    if (!snap.exists()) { cb(null); return; }
    const d = snap.data();
    cb({
      salary: d.salary ?? 0,
      extraIncome: d.extraIncome ?? 0,
      expenses: d.expenses ?? 0,
      commitments: d.commitments ?? 0,
      savings: d.savings ?? 0,
      age: d.age ?? 25,
      goal: d.goal ?? '',
    });
  });
}

// ─── Decisions ────────────────────────────────────────────────────────────────

export interface StoredDecision {
  id: string;
  decision: DecisionData;
  analysis: AnalysisResult;
  createdAt: Date;
}

export async function saveDecision(
  uid: string,
  decision: DecisionData,
  analysis: AnalysisResult,
): Promise<string> {
  const ref = await addDoc(collection(db, 'users', uid, 'decisions'), {
    decision,
    analysis,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function deleteDecision(uid: string, decisionId: string): Promise<void> {
  await deleteDoc(doc(db, 'users', uid, 'decisions', decisionId));
}

export function subscribeToDecisions(
  uid: string,
  cb: (decisions: StoredDecision[]) => void,
  maxItems = 20,
) {
  const q = query(
    collection(db, 'users', uid, 'decisions'),
    orderBy('createdAt', 'desc'),
    limit(maxItems),
  );
  return onSnapshot(q, (snap: QuerySnapshot) => {
    const decisions: StoredDecision[] = snap.docs.map(d => ({
      id: d.id,
      decision: d.data().decision as DecisionData,
      analysis: d.data().analysis as AnalysisResult,
      createdAt: (d.data().createdAt as Timestamp)?.toDate() ?? new Date(),
    }));
    cb(decisions);
  });
}

// ─── Chat Messages ─────────────────────────────────────────────────────────

export interface StoredMessage {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
}

export async function saveChatMessage(
  uid: string,
  text: string,
  isUser: boolean,
): Promise<string> {
  const ref = await addDoc(collection(db, 'users', uid, 'chatMessages'), {
    text,
    isUser,
    timestamp: serverTimestamp(),
  });
  return ref.id;
}

export function subscribeToChatMessages(
  uid: string,
  cb: (messages: StoredMessage[]) => void,
  maxItems = 60,
) {
  const q = query(
    collection(db, 'users', uid, 'chatMessages'),
    orderBy('timestamp', 'desc'),
    limit(maxItems),
  );
  return onSnapshot(q, (snap: QuerySnapshot) => {
    const msgs: StoredMessage[] = snap.docs.map(d => ({
      id: d.id,
      text: d.data().text as string,
      isUser: d.data().isUser as boolean,
      timestamp: (d.data().timestamp as Timestamp)?.toDate() ?? new Date(),
    }));
    cb(msgs);
  });
}

export async function clearChatHistory(uid: string): Promise<void> {
  const q = query(collection(db, 'users', uid, 'chatMessages'), orderBy('timestamp', 'desc'), limit(200));
  const snap = await getDocs(q);
  const batch = writeBatch(db);
  snap.docs.forEach(d => batch.delete(d.ref));
  await batch.commit();
}

// ─── Score History ────────────────────────────────────────────────────────────

export interface ScoreEntry {
  score: number;
  date: Date;
}

export function subscribeToScoreHistory(
  uid: string,
  cb: (history: ScoreEntry[]) => void,
  maxItems = 30,
) {
  const q = query(
    collection(db, 'users', uid, 'scoreHistory'),
    orderBy('date', 'desc'),
    limit(maxItems),
  );
  return onSnapshot(q, (snap: QuerySnapshot) => {
    const history: ScoreEntry[] = snap.docs.map(d => ({
      score: d.data().score as number,
      date: (d.data().date as Timestamp)?.toDate() ?? new Date(),
    }));
    cb(history);
  });
}
