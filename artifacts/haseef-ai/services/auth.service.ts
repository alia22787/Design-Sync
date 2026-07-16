import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile as fbUpdateProfile,
  sendPasswordResetEmail,
  User as FirebaseUser,
} from 'firebase/auth';
import { auth } from '@/config/firebase';
import { createUserDocument } from './firestore.service';

export async function registerWithEmail(
  name: string,
  email: string,
  password: string,
): Promise<FirebaseUser> {
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  // Set display name on the Firebase Auth user
  await fbUpdateProfile(credential.user, { displayName: name });
  // Create Firestore user document
  await createUserDocument(credential.user.uid, { name, email });
  return credential.user;
}

export async function loginWithEmail(
  email: string,
  password: string,
): Promise<FirebaseUser> {
  const credential = await signInWithEmailAndPassword(auth, email, password);
  return credential.user;
}

export async function logout(): Promise<void> {
  await signOut(auth);
}

export async function resetPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email);
}

export type { FirebaseUser };
