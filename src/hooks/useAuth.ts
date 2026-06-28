import { useEffect } from 'react'
import { useAuthStore } from '@/stores/authStore'
import { onAuthChange, getUserProfile, setUserOnline } from '@/lib/firebase/authService'

// ============================================================
// useAuthInit — called ONCE at App root
// Sets up Firebase onAuthStateChanged listener
// ============================================================

export const useAuthInit = () => {
  const { setUser, setLoading, reset } = useAuthStore()

  useEffect(() => {
    const unsubscribe = onAuthChange(async (firebaseUser) => {
      if (!firebaseUser) {
        reset()
        return
      }

      try {
        const profile = await getUserProfile(firebaseUser.uid)
        if (!profile) {
          // User exists in Auth but not in Firestore — shouldn't happen in prod
          console.error('User profile not found in Firestore:', firebaseUser.uid)
          reset()
          return
        }
        setUser(profile)
        // Mark online
        await setUserOnline(firebaseUser.uid)
      } catch (err) {
        console.error('Error loading user profile:', err)
        reset()
      }
    })

    return () => unsubscribe()
  }, [setUser, setLoading, reset])
}

// ============================================================
// useCurrentUser — read current user from store
// ============================================================

export const useCurrentUser = () => {
  return useAuthStore((s) => s.user)
}

export const useAuthLoading = () => {
  return useAuthStore((s) => s.loading)
}
