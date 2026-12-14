import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { isFirebaseConfigured } from './firebaseConfig'
import { loadHomebrew, saveHomebrew } from './homebrew'
import { loadDeck, loadSavedDecks, onDeckChange, onSavedDecksChange, saveDeck, saveSavedDecks } from './monsterCards'
import { loadTypedDeck, onTypedDeckChange, saveTypedDeck } from './cardDeck'
import { loadSupplements, saveSupplements } from './supplements'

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
  const cloudDeckIdsRef = useRef(new Set())
  const applyingCloudRef = useRef(false)

  // Firebase se carga bajo demanda (chunk aparte) para no engordar el bundle inicial
  useEffect(() => {
    if (!isFirebaseConfigured) return
    let cancelled = false
    let unsub = null
    Promise.all([import('firebase/auth'), import('./firebase')])
      .then(([{ onAuthStateChanged }, { auth }]) => {
        if (cancelled) return
        if (!auth) {
          setLoading(false)
          return
        }
        unsub = onAuthStateChanged(auth, (u) => {
          setUser(u || null)
          setLoading(false)
        })
      })
      .catch(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
      if (unsub) unsub()
    }
  }, [])

  useEffect(() => {
    if (!isFirebaseConfigured || !user?.uid) return
    let active = true
    let cleanup = () => {}
    import('./userCloud').then((cloud) => {
      if (!active) return
      const { ROSTER_STORAGE_KEY, deleteCloudMonsterDeck, migrateLocalDataToCloud, notifyRosterChanged, saveCloudMonsterDeck, saveCloudPrefs, subscribeUserCloud } = cloud
      setSyncing(true)
      setError('')

      const localHb = loadHomebrew()
      const localDecks = loadSavedDecks()
      const localPrefs = {
        supplements: loadSupplements(),
        activeMonsterDeck: loadDeck(),
        activeSpellDeck: loadTypedDeck('spells'),
        activeMagicDeck: loadTypedDeck('magic'),
      }
      let localChars = []
      try {
        const parsed = JSON.parse(localStorage.getItem(ROSTER_STORAGE_KEY) || '[]')
        if (Array.isArray(parsed)) localChars = parsed
      } catch {}

      migrateLocalDataToCloud(user.uid, {
        localCharacters: localChars,
        localMonsters: localHb.monsters,
        localMagic: localHb.magic,
        localMonsterDecks: localDecks,
        localPrefs,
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
        onMonsterDecks: (cloudDecks) => {
          if (!active) return
          cloudDeckIdsRef.current = new Set(cloudDecks.map((d) => d.id))
          applyingCloudRef.current = true
          try {
            saveSavedDecks(cloudDecks)
          } finally {
            applyingCloudRef.current = false
          }
          setSyncing(false)
        },
        onPrefs: (cloudPrefs) => {
          if (!active || !cloudPrefs) return
          applyingCloudRef.current = true
          try {
            if (cloudPrefs.supplements) saveSupplements(cloudPrefs.supplements)
            if (Array.isArray(cloudPrefs.activeMonsterDeck)) saveDeck(cloudPrefs.activeMonsterDeck)
            if (Array.isArray(cloudPrefs.activeSpellDeck)) saveTypedDeck('spells', cloudPrefs.activeSpellDeck)
            if (Array.isArray(cloudPrefs.activeMagicDeck)) saveTypedDeck('magic', cloudPrefs.activeMagicDeck)
          } finally {
            applyingCloudRef.current = false
          }
          setSyncing(false)
        },
        onError: (err) => {
          if (!active) return
          setError(err?.message || 'Error de conexión con Firestore')
          setSyncing(false)
        },
      })

      // Sync local changes to saved monster decks & active prefs/decks back to Firestore (debounced)
      let prefsTimer = null
      const pushPrefsDebounced = () => {
        if (applyingCloudRef.current || !active) return
        clearTimeout(prefsTimer)
        prefsTimer = setTimeout(() => {
          saveCloudPrefs(user.uid, {
            supplements: loadSupplements(),
            activeMonsterDeck: loadDeck(),
            activeSpellDeck: loadTypedDeck('spells'),
            activeMagicDeck: loadTypedDeck('magic'),
          }).catch(() => {})
        }, 450)
      }

      let decksTimer = null
      const pushSavedDecksDebounced = () => {
        if (applyingCloudRef.current || !active) return
        clearTimeout(decksTimer)
        decksTimer = setTimeout(async () => {
          const current = loadSavedDecks()
          const curIds = new Set(current.map((d) => d.id))
          for (const oldId of cloudDeckIdsRef.current) {
            if (!curIds.has(oldId)) {
              deleteCloudMonsterDeck(user.uid, oldId).catch(() => {})
            }
          }
          for (const deck of current) {
            saveCloudMonsterDeck(user.uid, deck).catch(() => {})
          }
          cloudDeckIdsRef.current = curIds
        }, 450)
      }

      const unsubLocalSavedDecks = onSavedDecksChange(pushSavedDecksDebounced)
      const unsubLocalMonsterDeck = onDeckChange(pushPrefsDebounced)
      const unsubLocalSpellDeck = onTypedDeckChange('spells', pushPrefsDebounced)
      const unsubLocalMagicDeck = onTypedDeckChange('magic', pushPrefsDebounced)
      const onSuppsEvt = () => pushPrefsDebounced()
      window.addEventListener('sombraoscura-supplements-changed', onSuppsEvt)

      cleanup = () => {
        clearTimeout(prefsTimer)
        clearTimeout(decksTimer)
        unsub()
        unsubLocalSavedDecks()
        unsubLocalMonsterDeck()
        unsubLocalSpellDeck()
        unsubLocalMagicDeck()
        window.removeEventListener('sombraoscura-supplements-changed', onSuppsEvt)
      }
    })
    return () => {
      active = false
      cleanup()
    }
  }, [user?.uid])

  const signInGoogle = async () => {
    if (!isFirebaseConfigured) return
    setError('')
    const [{ signInWithPopup, signInWithRedirect }, { auth, googleProvider }] = await Promise.all([import('firebase/auth'), import('./firebase')])
    if (!auth || !googleProvider) return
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
    if (!isFirebaseConfigured) return
    setError('')
    const [{ signOut }, { auth }] = await Promise.all([import('firebase/auth'), import('./firebase')])
    if (auth) await signOut(auth)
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
        title="Iniciá sesión con Google para guardar tus PJs, monstruos, mazos y preferencias en la nube"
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
