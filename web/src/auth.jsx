import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { onAuthStateChanged, signInWithPopup, signInWithRedirect, signOut } from 'firebase/auth'
import { auth, googleProvider, isFirebaseConfigured } from './firebase'
import { loadHomebrew, saveHomebrew } from './homebrew'
import {
  ROSTER_STORAGE_KEY,
  mergeById,
  migrateLocalDataToCloud,
  notifyRosterChanged,
  subscribeUserCloud,
} from './userCloud'

const AuthCtx = createContext({
  user: null,
  loading: false,
  syncing: false,
  error: '',
  isConfigured: false,
  signInGoogle: async () => {},
  signOutUser: async () => {},
})

export function useAuth() {
  return useContext(AuthCtx)
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(isFirebaseConfigured)
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState('')
  const latestHbRef = useRef({ monsters: null, magic: null })

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return
    return onAuthStateChanged(auth, (u) => {
      setUser(u || null)
      setLoading(false)
    })
  }, [])

  useEffect(() => {
    if (!isFirebaseConfigured || !user?.uid) return
    let active = true
    setSyncing(true)
    setError('')

    const localHb = loadHomebrew()
    let localChars = []
    try {
      const parsed = JSON.parse(localStorage.getItem(ROSTER_STORAGE_KEY) || '[]')
      if (Array.isArray(parsed)) localChars = parsed
    } catch {}

    migrateLocalDataToCloud(user.uid, {
      localCharacters: localChars,
      localMonsters: localHb.monsters,
      localMagic: localHb.magic,
    }).catch((err) => {
      if (active) setError(err?.message || 'Error al sincronizar datos locales')
    })

    const unsub = subscribeUserCloud(user.uid, {
      onCharacters: (cloudChars) => {
        if (!active) return
        try {
          localStorage.setItem(ROSTER_STORAGE_KEY, JSON.stringify(cloudChars))
          notifyRosterChanged()
        } catch {}
        setSyncing(false)
      },
      onMonsters: (cloudMonsters) => {
        if (!active) return
        latestHbRef.current.monsters = cloudMonsters
        const cur = loadHomebrew()
        saveHomebrew({
          monsters: cloudMonsters,
          magic: latestHbRef.current.magic ?? cur.magic,
        })
        setSyncing(false)
      },
      onMagicItems: (cloudMagic) => {
        if (!active) return
        latestHbRef.current.magic = cloudMagic
        const cur = loadHomebrew()
        saveHomebrew({
          monsters: latestHbRef.current.monsters ?? cur.monsters,
          magic: cloudMagic,
        })
        setSyncing(false)
      },
      onError: (err) => {
        if (!active) return
        setError(err?.message || 'Error de conexión con Firestore')
        setSyncing(false)
      },
    })

    return () => {
      active = false
      unsub()
    }
  }, [user?.uid])

  const signInGoogle = async () => {
    if (!isFirebaseConfigured || !auth || !googleProvider) return
    setError('')
    try {
      await signInWithPopup(auth, googleProvider)
    } catch (err) {
      if (err?.code === 'auth/popup-blocked' || err?.code === 'auth/cancelled-popup-request') {
        await signInWithRedirect(auth, googleProvider)
      } else if (err?.code !== 'auth/popup-closed-by-user') {
        setError(err?.message || 'No se pudo iniciar sesión con Google')
      }
    }
  }

  const signOutUser = async () => {
    if (!isFirebaseConfigured || !auth) return
    setError('')
    await signOut(auth)
  }

  return (
    <AuthCtx.Provider
      value={{
        user,
        loading,
        syncing,
        error,
        isConfigured: isFirebaseConfigured,
        signInGoogle,
        signOutUser,
      }}
    >
      {children}
    </AuthCtx.Provider>
  )
}

export function AccountButton({ compact = false }) {
  const { user, loading, syncing, isConfigured, signInGoogle, signOutUser } = useAuth()
  if (!isConfigured) return null
  if (loading) return <span className="hint" style={{ fontSize: '.78rem' }}>…</span>

  if (!user) {
    return (
      <button
        type="button"
        className={`btn ghost sm account-btn${compact ? ' compact' : ''}`}
        onClick={signInGoogle}
        title="Iniciá sesión con Google para guardar tus PJs y monstruos privados en la nube"
      >
        ☁ {compact ? 'Entrar' : 'Iniciar sesión'}
      </button>
    )
  }

  const firstName = (user.displayName || user.email || 'Cuenta').split(' ')[0]
  return (
    <div className={`account-chip${compact ? ' compact' : ''}`}>
      {user.photoURL && <img src={user.photoURL} alt="" className="account-avatar" referrerPolicy="no-referrer" />}
      <span className="account-name" title={`${user.email || ''} · ${syncing ? 'Sincronizando…' : 'Guardado en tu nube privada'}`}>
        {firstName} <small>{syncing ? '↻' : '☁'}</small>
      </span>
      <button type="button" className="btn ghost sm" onClick={signOutUser} title="Cerrar sesión">
        Salir
      </button>
    </div>
  )
}
