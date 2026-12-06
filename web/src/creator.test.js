import { describe, it, expect } from 'vitest'
import { mod, fmtOro, tituloDe, armas, armasPermitidas } from './data'
import { derivados, armasEquipo } from './Creator'

const base = (over = {}) => ({
  stats: { fue: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 },
  clase: 'guerrero', linaje: 'humano', nivel: 1, alineamiento: 'Legal',
  items: [], oro0: 500, bonos: { atq: 0, ca: 0, conj: 0 }, maestrias: [],
  ...over,
})

describe('modificadores de característica', () => {
  it.each([[3, -4], [5, -3], [7, -2], [9, -1], [10, 0], [11, 0], [12, 1], [14, 2], [16, 3], [18, 4]])('mod(%i) = %i', (v, m) => {
    expect(mod(v)).toBe(m)
  })
})

describe('oro y títulos', () => {
  it('formatea monedas', () => {
    expect(fmtOro(500)).toBe('5 mo')
    expect(fmtOro(1234)).toBe('12 mo 3 mp 4 mc')
    expect(fmtOro(0)).toBe('0 mo')
  })
  it('título por tramo de nivel y alineamiento', () => {
    expect(tituloDe('guerrero', 'Legal', 1)).toBe('Paje')
    expect(tituloDe('guerrero', 'Caótico', 3)).toBe('Bandido')
    expect(tituloDe('mago', 'Neutral', 9)).toBe('Druida')
  })
})

describe('derivados: CA, espacios y talentos', () => {
  it('CA sin armadura = 10 + DES', () => {
    expect(derivados(base({ stats: { ...base().stats, des: 14 } })).ca).toBe(12)
  })
  it('gambesón + escudo suman correctamente', () => {
    const pj = base({ items: [
      { k: 'armadura', id: 'gambeson', cant: 1, eq: true },
      { k: 'armadura', id: 'escudo', cant: 1, eq: true },
    ] })
    expect(derivados(pj).ca).toBe(11 + 0 + 2)
  })
  it('armadura sin equipar no cuenta', () => {
    const pj = base({ items: [{ k: 'armadura', id: 'placas', cant: 1, eq: false }] })
    expect(derivados(pj).ca).toBe(10)
  })
  it('guerrero suma CON a los espacios; otras clases no', () => {
    const stats = { ...base().stats, fue: 12, con: 14 }
    expect(derivados(base({ stats })).espacios).toBe(12 + 2)
    expect(derivados(base({ stats, clase: 'ladron' })).espacios).toBe(12)
  })
  it('talentos: 1 cada 2 niveles (redondeo arriba) + 1 si humano', () => {
    expect(derivados(base({ nivel: 1, linaje: 'elfo' })).nTal).toBe(1)
    expect(derivados(base({ nivel: 4, linaje: 'elfo' })).nTal).toBe(2)
    expect(derivados(base({ nivel: 5, linaje: 'humano' })).nTal).toBe(4)
  })
  it('maestría solo del guerrero: +1 + floor(nivel/2)', () => {
    expect(derivados(base({ nivel: 4, maestrias: ['larga'] })).maesBonus).toBe(3)
    expect(derivados(base({ clase: 'ladron', nivel: 4, maestrias: ['daga'] })).maesBonus).toBe(0)
  })
  it('monedas: >100 ocupan espacio', () => {
    expect(derivados(base({ oro0: 100 * 100 })).espMonedas).toBe(0) // 100 mo: gratis
    expect(derivados(base({ oro0: 250 * 100 })).espMonedas).toBe(2) // 250 monedas: 150 extra = 2 espacios
    expect(derivados(base({ oro0: 500 })).espMonedas).toBe(0)
  })
})

describe('aviso escudo + arma a dos manos', () => {
  const escudo = { k: 'armadura', id: 'escudo', cant: 1, eq: true }
  it('no avisa con espada bastarda o larga + escudo', () => {
    for (const id of ['bastarda', 'larga']) {
      expect(derivados(base({ items: [escudo, { k: 'arma', id, cant: 1 }] })).avisoEscudo2M).toEqual([])
    }
  })
  it('no avisa si además lleva un arco largo pero tiene arma de una mano', () => {
    const pj = base({ items: [escudo, { k: 'arma', id: 'larga', cant: 1 }, { k: 'arma', id: 'arcolargo', cant: 1 }] })
    expect(derivados(pj).avisoEscudo2M).toEqual([])
  })
  it('avisa y nombra el arma si todas requieren dos manos', () => {
    const pj = base({ items: [escudo, { k: 'arma', id: 'montante', cant: 1 }] })
    expect(derivados(pj).avisoEscudo2M).toEqual(['Espada montante'])
  })
  it('sin escudo no avisa', () => {
    expect(derivados(base({ items: [{ k: 'arma', id: 'montante', cant: 1 }] })).avisoEscudo2M).toEqual([])
  })
})

describe('restricciones por clase', () => {
  it('todas las armas permitidas existen', () => {
    const ids = new Set(armas.map((a) => a.id))
    for (const lista of Object.values(armasPermitidas)) {
      if (lista) for (const id of lista) expect(ids.has(id)).toBe(true)
    }
  })
})

describe('armasEquipo y ataque furtivo', () => {
  it('Daga (Sutil, Arrojadiza) usa DES tanto en CC como a distancia si DES > FUE', () => {
    const pj = base({
      clase: 'ladron',
      stats: { fue: 9, des: 18, con: 10, int: 10, sab: 10, car: 10 },
      items: [{ k: 'arma', id: 'daga', cant: 1 }],
    })
    const [daga] = armasEquipo(pj, derivados(pj))
    expect(daga.atq).toBe('CC +4 / Dist +4')
  })

  it('armasEquipo no duplica filas si hay dos entradas de la misma arma', () => {
    const pj = base({
      clase: 'mago',
      items: [{ k: 'arma', id: 'daga', cant: 1 }, { k: 'arma', id: 'daga', cant: 1 }],
    })
    expect(armasEquipo(pj, derivados(pj))).toHaveLength(1)
  })

  it('talento de ataque furtivo suma +1 dado al cálculo de Ladrón', () => {
    const pj = base({
      clase: 'ladron',
      nivel: 2,
      talentos: [{ tirada: 2, texto: 'Tu ataque furtivo tira +1 dado de daño de arma' }],
    })
    expect(derivados(pj).dadosFurtivo).toBe(3)
  })

  it('Kit de incursor ya usa la mochila gratis: una 2ª mochila ocupa 1 espacio', () => {
    const soloMochila = base({ items: [{ k: 'basico', id: 'mochila', cant: 1 }] })
    expect(derivados(soloMochila).usados).toBe(0)

    const kitMasMochila = base({
      items: [
        { k: 'kit', id: 'kit', cant: 1 },
        { k: 'basico', id: 'mochila', cant: 1 },
      ],
    })
    expect(derivados(kitMasMochila).usados).toBe(8)
  })

  it('Placas metálicas (3 esp.) no suma mod DES a la CA y suma +2 con escudo', () => {
    const pj = base({
      stats: { fue: 14, des: 16, con: 10, int: 10, sab: 10, car: 10 },
      items: [
        { k: 'armadura', id: 'placas', cant: 1, eq: true },
        { k: 'armadura', id: 'escudo', cant: 1, eq: true },
      ],
    })
    const D = derivados(pj)
    expect(D.ca).toBe(17)
    expect(D.usados).toBe(4)
  })

  it('un objeto mágico borrado no rompe derivados()', () => {
    const pj = base({ items: [{ k: 'magico', id: 'hb-inexistente', cant: 1 }] })
    expect(() => derivados(pj)).not.toThrow()
    expect(derivados(pj).usados).toBe(0)
  })
})
