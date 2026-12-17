import { describe, expect, it } from 'vitest'
import { estresGrupo, nivelEstres, pjsEnCuadro } from './combatDesgaste'

const pj = (extra = {}) => ({ nombre: 'A', pg: 10, pgMax: 10, muerto: false, conjuros: [{ gastado: false }, { gastado: false }], pociones: 1, pocionesIni: 1, ...extra })

describe('estrés del grupo (criterio nuestro)', () => {
  it('un grupo intacto tiene 0 y uno sin PG ni recursos, 1', () => {
    expect(estresGrupo([pj()]).valor).toBe(0)
    const roto = estresGrupo([pj({ pg: 0, conjuros: [{ gastado: true }, { gastado: true }], pociones: 0 })])
    expect(roto.valor).toBe(1)
    expect(roto.nivel.etiqueta).toBe('Al límite')
  })
  it('pondera PG, conjuros y pociones y reparte el peso si no hay conjuros ni pociones', () => {
    const e = estresGrupo([pj({ pg: 5, conjuros: [{ gastado: true }, { gastado: false }], pociones: 1 })])
    expect(e.valor).toBeCloseTo((0.5 * 0.6 + 0.5 * 0.25 + 0 * 0.15) / 1, 5)
    expect(estresGrupo([pj({ pg: 5, conjuros: [], pociones: 0, pocionesIni: 0 })]).valor).toBeCloseTo(0.5, 5)
  })
  it('los muertos cuentan como PG perdidos', () => {
    expect(estresGrupo([pj({ muerto: true }), pj({ nombre: 'B' })]).pgPerdido).toBeCloseTo(0.5, 5)
  })
  it('niveles', () => {
    expect(nivelEstres(0.1).etiqueta).toBe('Fresco')
    expect(nivelEstres(0.3).etiqueta).toBe('Cansado')
    expect(nivelEstres(0.6).etiqueta).toBe('Maltrecho')
  })
})

describe('estado de los PJ dentro de un combate animado', () => {
  const previo = { pjs: [pj({ conjuros: [{ gastado: true }, { gastado: false }, { gastado: false }] })] }
  const registro = [
    { texto: 'Iniciativa', estado: [{ nombre: 'A', pg: 10, pgMax: 10 }] },
    { texto: 'A lanza Dormir', evento: 'conjuro', actor: 'A', estado: [{ nombre: 'A', pg: 10, pgMax: 10 }] },
    { texto: 'A recibe 4 de daño', actor: 'G', estado: [{ nombre: 'A', pg: 6, pgMax: 10 }] },
    { texto: 'A bebe una poción', actor: 'A', estado: [{ nombre: 'A', pg: 6, pgMax: 10 }] },
    { texto: 'fin', actor: 'G', estado: [{ nombre: 'A', pg: 9, pgMax: 10 }] },
  ]
  const paso = { registro, pjs: [pj({ pg: 9, pociones: 0, conjuros: [{ gastado: true }, { gastado: true }, { gastado: false }] })] }
  it('al principio coincide con el estado previo', () => {
    const [p] = pjsEnCuadro(paso, previo, 0)
    expect(p.conjuros.filter((c) => c.gastado)).toHaveLength(1)
    expect(p.pociones).toBe(1)
    expect(p.pg).toBe(10)
  })
  it('va gastando conjuros y pociones a medida que ocurren y toma los PG del cuadro', () => {
    const [a] = pjsEnCuadro(paso, previo, 2)
    expect(a.conjuros.filter((c) => c.gastado)).toHaveLength(2)
    expect(a.pg).toBe(6)
    expect(a.pociones).toBe(1)
    const [b] = pjsEnCuadro(paso, previo, 3)
    expect(b.pociones).toBe(0)
  })
  it('en el último cuadro devuelve el estado final del paso', () => {
    expect(pjsEnCuadro(paso, previo, 4)).toBe(paso.pjs)
  })
})
