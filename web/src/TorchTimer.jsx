import { useEffect, useRef, useState } from 'react'
import { IconBell, IconBellOff, IconClose, IconD20, IconMoon, IconPause, IconPlay, IconSun, IconTorch, IconTorchOut } from './Icons'

const KEY = 'sombraoscura_torch_v1'
const HOUR = 60 * 60 * 1000

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY))
    if (s && typeof s.rem === 'number') return { open: false, muted: false, keepAwake: true, ...s }
  } catch {}
  return { running: false, rem: HOUR, endAt: null, open: false, muted: false, keepAwake: true }
}

function beep(kind) {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    if (kind === 'out') {
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(220, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(75, ctx.currentTime + 0.9)
      gain.gain.setValueAtTime(0.18, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.95)
      osc.start()
      osc.stop(ctx.currentTime + 1)
    } else {
      osc.type = 'sine'
      osc.frequency.setValueAtTime(440, ctx.currentTime)
      gain.gain.setValueAtTime(0.1, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35)
      osc.start()
      osc.stop(ctx.currentTime + 0.38)
    }
  } catch {}
}

function fmt(ms) {
  const s = Math.ceil(Math.max(0, ms) / 1000)
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
}

export default function TorchTimer() {
  const [st, setSt] = useState(load)
  const [now, setNow] = useState(Date.now)
  const [wakeActive, setWakeActive] = useState(false)
  const warnedRef = useRef({ five: false, zero: false })
  const wakeRef = useRef(null)
  const wrapRef = useRef(null)
  const canWake = typeof navigator !== 'undefined' && 'wakeLock' in navigator

  useEffect(() => {
    if (!st.open) return
    const onDown = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setSt((x) => ({ ...x, open: false })) }
    const onKey = (e) => { if (e.key === 'Escape') setSt((x) => ({ ...x, open: false })) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('touchstart', onDown, { passive: true })
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('touchstart', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [st.open])

  const left = st.running && st.endAt ? Math.max(0, st.endAt - now) : st.rem

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify({ running: st.running, rem: st.rem, endAt: st.endAt, muted: st.muted, keepAwake: st.keepAwake }))
  }, [st.running, st.rem, st.endAt, st.muted, st.keepAwake])

  useEffect(() => {
    if (!canWake) return
    let cancelled = false
    const acquire = async () => {
      if (!st.running || !st.keepAwake || document.visibilityState !== 'visible') return
      try {
        const sentinel = await navigator.wakeLock.request('screen')
        if (cancelled) { sentinel.release().catch(() => {}); return }
        wakeRef.current = sentinel
        setWakeActive(true)
        sentinel.addEventListener('release', () => {
          if (wakeRef.current === sentinel) wakeRef.current = null
          setWakeActive(false)
        })
      } catch {
        setWakeActive(false)
      }
    }
    const release = () => {
      if (wakeRef.current) {
        wakeRef.current.release().catch(() => {})
        wakeRef.current = null
      }
      setWakeActive(false)
    }
    if (st.running && st.keepAwake) acquire()
    else release()
    const onVis = () => {
      if (document.visibilityState === 'visible' && st.running && st.keepAwake) acquire()
    }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVis)
      release()
    }
  }, [st.running, st.keepAwake, canWake])

  useEffect(() => {
    if (!st.running) return
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [st.running])

  useEffect(() => {
    if (!st.running) return
    if (left <= 5 * 60 * 1000 && left > 0 && !warnedRef.current.five) {
      warnedRef.current.five = true
      if (!st.muted) beep('warn')
    }
    if (left <= 0 && !warnedRef.current.zero) {
      warnedRef.current.zero = true
      if (!st.muted) beep('out')
      setSt((x) => ({ ...x, running: false, rem: 0, endAt: null, open: true }))
    }
  }, [left, st.running, st.muted])

  const toggleRun = () => {
    const t = Date.now()
    setNow(t)
    if (st.running) {
      setSt((x) => ({ ...x, running: false, rem: Math.max(0, (x.endAt || t) - t), endAt: null }))
    } else {
      const base = left > 0 ? left : HOUR
      warnedRef.current = { five: base <= 5 * 60 * 1000, zero: false }
      setSt((x) => ({ ...x, running: true, rem: base, endAt: t + base }))
    }
  }

  const reset = (ms) => {
    const t = Date.now()
    setNow(t)
    warnedRef.current = { five: ms <= 5 * 60 * 1000, zero: false }
    setSt((x) => ({ ...x, rem: ms, endAt: x.running ? t + ms : null }))
  }

  const shift = (deltaMin) => {
    const next = Math.max(0, Math.min(HOUR * 2, left + deltaMin * 60 * 1000))
    reset(next)
  }

  const rollTravel = () => {
    const mins = (1 + Math.floor(Math.random() * 6)) * 10
    reset(mins * 60 * 1000)
  }

  const pct = Math.min(100, (left / HOUR) * 100)
  const state = left === 0 ? 'out' : left <= 10 * 60 * 1000 ? 'low' : st.running ? 'lit' : 'idle'

  return (
    <aside ref={wrapRef} className={`torch-wrap noprint ${state}${st.open ? ' open' : ''}`} aria-label="Temporizador de antorcha">
      {st.open && (
        <div className="torch-pop">
          <div className="torch-head">
            <span><IconTorch size={16} /> Antorcha</span>
            <div className="torch-head-btns">
              <button type="button" className="t-icon" title={st.muted ? 'Activar sonido' : 'Silenciar'} onClick={() => setSt((x) => ({ ...x, muted: !x.muted }))}>
                {st.muted ? <IconBellOff size={15} /> : <IconBell size={15} />}
              </button>
              <button type="button" className="t-icon" title="Minimizar" onClick={() => setSt((x) => ({ ...x, open: false }))}><IconClose size={15} /></button>
            </div>
          </div>

          <div className="torch-time">{fmt(left)}</div>
          <div className="torch-bar"><div style={{ width: `${pct}%` }} /></div>
          <div className="torch-status">
            {state === 'out'
              ? '¡Oscuridad total! Entorno letal.'
              : state === 'low'
                ? 'La llama parpadea… queda poca luz.'
                : st.running
                  ? <>Ardiendo en tiempo real{wakeActive && <> · <IconSun size={13} /> pantalla activa</>}</>
                  : 'En pausa'}
          </div>

          <div className="torch-actions">
            <button type="button" className="btn" onClick={toggleRun}>
              {st.running ? <><IconPause size={15} /> Pausar</> : left === 0 ? <><IconTorch size={15} /> Encender nueva</> : <><IconPlay size={15} /> Encender</>}
            </button>
            <button type="button" className="btn ghost" onClick={() => reset(HOUR)} title="Reiniciar a 60 minutos">60:00</button>
          </div>
          <div className="torch-sub">
            <button type="button" className="btn ghost" onClick={() => shift(-5)}>−5m</button>
            <button type="button" className="btn ghost" onClick={() => shift(5)}>+5m</button>
            <button type="button" className="btn ghost" onClick={rollTravel} title="Tirar tiempo restante (regla de viaje)"><IconD20 size={14} /> 1d6×10m</button>
          </div>
          {canWake && (
            <button
              type="button"
              className={`btn ghost sm torch-wake${st.keepAwake ? ' on' : ''}`}
              onClick={() => setSt((x) => ({ ...x, keepAwake: !x.keepAwake }))}
              title="Evita que se apague la pantalla del celular mientras la antorcha está corriendo"
            >
              {st.keepAwake ? <><IconSun size={14} /> Pantalla encendida: Sí</> : <><IconMoon size={14} /> Pantalla encendida: No</>}
            </button>
          )}
        </div>
      )}

      <button type="button" className="torch-pill" onClick={() => setSt((x) => ({ ...x, open: !x.open }))} title="Temporizador de antorcha">
        <span className="torch-flame" aria-hidden="true">{state === 'out' ? <IconTorchOut size={17} /> : <IconTorch size={17} />}</span>
        <span className="torch-num">{fmt(left)}</span>
      </button>
    </aside>
  )
}
