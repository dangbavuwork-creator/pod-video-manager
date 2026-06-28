import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type User as FirebaseUser,
} from 'firebase/auth'
import { doc, getDoc, setDoc, serverTimestamp, updateDoc } from 'firebase/firestore'
import { auth, db } from './config'
import { userDocRef, COLLECTIONS } from './collections'
import type { User, UserRole } from '@/types'

// ============================================================
// LOGIN
// ============================================================

export const loginWithEmail = async (email: string, password: string) => {
  const credential = await signInWithEmailAndPassword(auth, email, password)
  return credential.user
}

// ============================================================
// LOGOUT
// ============================================================

export const logout = async () => {
  const user = auth.currentUser
  if (user) {
    await updateDoc(doc(db, COLLECTIONS.USERS, user.uid), {
      isOnline: false,
      lastSeen: serverTimestamp(),
    })
  }
  await signOut(auth)
}

// ============================================================
// GET USER PROFILE FROM FIRESTORE
// ============================================================

export const getUserProfile = async (uid: string): Promise<User | null> => {
  const ref = userDocRef(uid)
  const snap = await getDoc(ref)
  if (!snap.exists()) return null
  return snap.data()
}

// ============================================================
// CREATE USER PROFILE (called after first login / admin creates user)
// ============================================================

export const createUserProfile = async (
  uid: string,
  data: { name: string; email: string; role: UserRole; avatar?: string }
) => {
  const ref = doc(db, COLLECTIONS.USERS, uid)
  await setDoc(ref, {
    ...data,
    isOnline: false,
    createdAt: serverTimestamp(),
  })
}

// ============================================================
// MARK USER ONLINE
// ============================================================

export const setUserOnline = async (uid: string) => {
  const ref = doc(db, COLLECTIONS.USERS, uid)
  await updateDoc(ref, {
    isOnline: true,
    lastSeen: serverTimestamp(),
  })
}

// ============================================================
// AUTH STATE OBSERVER
// Returns cleanup function
// ============================================================

export const onAuthChange = (
  callback: (firebaseUser: FirebaseUser | null) => void
) => {
  return onAuthStateChanged(auth, callback)
}
