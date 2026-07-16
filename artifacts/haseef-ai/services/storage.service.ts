import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { storage } from '@/config/firebase';

/**
 * Upload a profile image from a local URI (expo-image-picker result).
 * Returns the public download URL.
 */
export async function uploadProfileImage(uid: string, localUri: string): Promise<string> {
  const response = await fetch(localUri);
  const blob = await response.blob();
  const storageRef = ref(storage, `users/${uid}/profile-image.jpg`);
  await uploadBytes(storageRef, blob, { contentType: 'image/jpeg' });
  return getDownloadURL(storageRef);
}

/**
 * Upload a generic document file.
 * Returns the public download URL.
 */
export async function uploadDocument(uid: string, localUri: string, fileName: string): Promise<string> {
  const response = await fetch(localUri);
  const blob = await response.blob();
  const storageRef = ref(storage, `users/${uid}/documents/${fileName}`);
  await uploadBytes(storageRef, blob);
  return getDownloadURL(storageRef);
}

export async function deleteProfileImage(uid: string): Promise<void> {
  try {
    await deleteObject(ref(storage, `users/${uid}/profile-image.jpg`));
  } catch (_) {
    // File might not exist — ignore
  }
}
