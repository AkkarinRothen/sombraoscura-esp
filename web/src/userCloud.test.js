import { describe, expect, it } from 'vitest'
import {
  deserializeCharacterDoc,
  deserializeMonsterDeckDoc,
  deserializePrefsDoc,
  mergeById,
  sanitizeDocId,
  serializeCharacterDoc,
  serializeMagicItemDoc,
  serializeMonsterDeckDoc,
  serializeMonsterDoc,
  serializePrefsDoc,
} from './userCloud'

describe('userCloud — Firebase Firestore private schema & sync helpers', () => {
  it('sanitizes doc IDs safely', () => {
    expect(sanitizeDocId('pj_123/abc def')).toBe('pj_123-abc-def')
    expect(sanitizeDocId('')).toMatch(/^doc-/)
  })

  it('serializes and deserializes character docs matching firestore.rules schema', () => {
    const pj = {
      uid: 'char-001',
      nombre: 'Morwen',
      clase: 'bruja',
      linaje: 'humano',
      nivel: 3,
      stats: { fue: 8, des: 12, con: 10, int: 11, sab: 12, car: 16 },
      conjuros: ['caldero', 'mal-de-ojo'],
      guardadoEn: 1700000000000,
      _compartido: true,
    }
    const doc = serializeCharacterDoc(pj)
    expect(Object.keys(doc).sort()).toEqual(['clase', 'id', 'linaje', 'nivel', 'nombre', 'payload', 'updatedAt'])
    expect(doc.id).toBe('char-001')
    expect(doc.nivel).toBe(3)
    expect(doc.payload.length).toBeLessThanOrEqual(40000)

    const back = deserializeCharacterDoc(doc)
    expect(back.uid).toBe('char-001')
    expect(back.nombre).toBe('Morwen')
    expect(back.conjuros).toEqual(['caldero', 'mal-de-ojo'])
    expect(back._cloud).toBe(true)
    expect(back._compartido).toBeUndefined()
  })

  it('serializes monster and magic item docs matching firestore.rules constraints', () => {
    const mon = serializeMonsterDoc({
      id: 'hb-m-1',
      nombre: 'Goblin de Ceniza',
      ca: 13,
      pg: 7,
      al: 'C',
      nv: 2,
      desc: 'Acecha entre brasas.',
      stats: 'CA 13, PG 7',
      rasgos: ['Ígneo. Inmune al fuego.', ''],
    })
    expect(Object.keys(mon).sort()).toEqual(['al', 'ca', 'desc', 'id', 'nombre', 'nv', 'pg', 'rasgos', 'stats', 'updatedAt'])
    expect(mon.rasgos).toEqual(['Ígneo. Inmune al fuego.'])
    expect(mon.ca).toBe(13)

    const starNv = serializeMonsterDoc({ id: 'hb-m-2', nombre: 'Avatar', nv: '*', al: 'X', ca: 99, pg: 0 })
    expect(starNv.nv).toBe('*')
    expect(starNv.al).toBe('C')
    expect(starNv.ca).toBe(30)
    expect(starNv.pg).toBe(1)

    const mag = serializeMagicItemDoc({ id: 'hb-i-1', nombre: 'Anillo de Bruma', desc: 'Frío.', rasgos: ['Facultad. Invisible 1/día.'] })
    expect(Object.keys(mag).sort()).toEqual(['desc', 'id', 'nombre', 'rasgos', 'updatedAt'])
  })

  it('merges cloud and local items deduplicating by id (cloud wins)', () => {
    const merged = mergeById(
      [{ id: 'a', nombre: 'Cloud A' }],
      [{ id: 'a', nombre: 'Local A' }, { id: 'b', nombre: 'Local B' }]
    )
    expect(merged).toEqual([
      { id: 'a', nombre: 'Cloud A' },
      { id: 'b', nombre: 'Local B' },
    ])
  })

  it('serializes and deserializes saved Monster Decks and user Prefs matching firestore.rules', () => {
    const deck = serializeMonsterDeckDoc({
      id: 'deck-goblin',
      name: 'Emboscada Goblin',
      items: [{ id: 'goblin', qty: 4, note: 'Con antorchas' }],
      updatedAt: '2026-12-07T10:00:00.000Z',
    })
    expect(Object.keys(deck).sort()).toEqual(['id', 'name', 'payload', 'updatedAt'])
    expect(typeof deck.updatedAt).toBe('number')
    const backDeck = deserializeMonsterDeckDoc(deck)
    expect(backDeck.id).toBe('deck-goblin')
    expect(backDeck.items).toEqual([{ id: 'goblin', qty: 4, note: 'Con antorchas' }])

    const prefs = serializePrefsDoc({
      supplements: { cs1: true },
      activeMonsterDeck: [{ id: 'goblin', qty: 2 }],
      activeSpellDeck: [{ id: 'caldero', qty: 1 }],
      activeMagicDeck: [{ id: 'cs1-espada-esmeralda', qty: 1 }],
    })
    expect(Object.keys(prefs).sort()).toEqual(['activeMagicDeck', 'activeMonsterDeck', 'activeSpellDeck', 'supplements', 'updatedAt'])
    const backPrefs = deserializePrefsDoc(prefs)
    expect(backPrefs.supplements.cs1).toBe(true)
    expect(backPrefs.activeSpellDeck).toEqual([{ id: 'caldero', qty: 1 }])
  })
})
