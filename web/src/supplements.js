import { useEffect, useState } from 'react';
import {
  clases as coreClases,
  trasfondos as coreTrasfondos,
  armas as coreArmas,
  armaduras as coreArmaduras,
  deidades as coreDeidades,
} from './data';
import coreSpells from './spells.json';
import coreMonsters from './monsters.json';
import coreTreasures from './treasures.json';
import {
  cs1Clases,
  cs1Trasfondos,
  cs1SharedSpellCircles,
  cs1MagicItems,
} from './cs1Data';
import cs1Spells from './cs1Spells.json';
import cs1Monsters from './cs1Monsters.json';
import {
  cs2Clases,
  cs2Armas,
  cs2MagicItems,
} from './cs2Data';
import cs2Monsters from './cs2Monsters.json';
import {
  cs3Clases,
  cs3Trasfondos,
  cs3Armas,
  cs3Armaduras,
  cs3Deidades,
  cs3MagicItems,
} from './cs3Data';
import cs3Spells from './cs3Spells.json';
import cs3Monsters from './cs3Monsters.json';

export const SUPPLEMENTS_STORAGE_KEY = 'sombraoscura_supplements_v1';
const SUPPLEMENTS_EVENT = 'sombraoscura-supplements-changed';

export const SUPPLEMENTS = [
  {
    id: 'cs1',
    shortLabel: 'CS1',
    name: 'Cursed Scroll 1',
    subtitle: '¡Diablería!',
    description: '3 clases (Caballero de San Ydris, Brujo, Bruja), 6 patrones, 46 conjuros de bruja, 14 monstruos, 20 antecedentes, percances y tablas de El Crepúsculo.',
  },
  {
    id: 'cs2',
    shortLabel: 'CS2',
    name: 'Cursed Scroll 2',
    subtitle: 'Arenas Rojas',
    description: '3 clases (Jinete del Desierto, Luchador de Foso, Ras-Godai), 9 armas, 8 venenos, 8 monturas, combates de foso, heridas persistentes, 14 monstruos y tablas de El Djurum.',
  },
  {
    id: 'cs3',
    shortLabel: 'CS3',
    name: 'Cursed Scroll 3',
    subtitle: 'Sol de Medianoche',
    description: '2 clases (Lobo de Mar, Vidente), 20 conjuros de vidente, 20 trasfondos nórdicos, Dioses Antiguos, embarcaciones, juramentos, 12 monstruos y tablas de Andrik y el Mar Ártico.',
  },
];

export const DEFAULT_SUPPLEMENTS = { cs1: false, cs2: false, cs3: false };

export function loadSupplements() {
  try {
    const raw = localStorage.getItem(SUPPLEMENTS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SUPPLEMENTS };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_SUPPLEMENTS, ...(parsed && typeof parsed === 'object' ? parsed : {}) };
  } catch {
    return { ...DEFAULT_SUPPLEMENTS };
  }
}

export function saveSupplements(next) {
  const normalized = { ...DEFAULT_SUPPLEMENTS, ...next };
  try {
    localStorage.setItem(SUPPLEMENTS_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // ignore quota/private mode errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SUPPLEMENTS_EVENT, { detail: normalized }));
  }
  return normalized;
}

export function toggleSupplement(id) {
  const cur = loadSupplements();
  return saveSupplements({ ...cur, [id]: !cur[id] });
}

export function useSupplements() {
  const [supps, setSupps] = useState(() => loadSupplements());

  useEffect(() => {
    const onCustom = (e) => {
      if (e.detail) setSupps(e.detail);
      else setSupps(loadSupplements());
    };
    const onStorage = (e) => {
      if (e.key === SUPPLEMENTS_STORAGE_KEY) setSupps(loadSupplements());
    };
    window.addEventListener(SUPPLEMENTS_EVENT, onCustom);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(SUPPLEMENTS_EVENT, onCustom);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  return {
    supps,
    toggle: (id) => setSupps(toggleSupplement(id)),
    set: (id, value) => setSupps(saveSupplements({ ...loadSupplements(), [id]: !!value })),
  };
}

export function getClases(supps = DEFAULT_SUPPLEMENTS) {
  const out = [...coreClases];
  if (supps?.cs1) out.push(...cs1Clases);
  if (supps?.cs2) out.push(...cs2Clases);
  if (supps?.cs3) out.push(...cs3Clases);
  return out;
}

export function getAllClases() {
  return [...coreClases, ...cs1Clases, ...cs2Clases, ...cs3Clases];
}

export function getArmas(supps = DEFAULT_SUPPLEMENTS) {
  const out = [...coreArmas];
  if (supps?.cs2) out.push(...cs2Armas);
  if (supps?.cs3) out.push(...cs3Armas);
  return out;
}

export function getAllArmas() {
  return [...coreArmas, ...cs2Armas, ...cs3Armas];
}

export function getArmaduras(supps = DEFAULT_SUPPLEMENTS) {
  return supps?.cs3 ? [...coreArmaduras, ...cs3Armaduras] : coreArmaduras;
}

export function getAllArmaduras() {
  return [...coreArmaduras, ...cs3Armaduras];
}

export function getDeidades(supps = DEFAULT_SUPPLEMENTS) {
  return supps?.cs3 ? [...coreDeidades, ...cs3Deidades] : coreDeidades;
}

export function getAllDeidades() {
  return [...coreDeidades, ...cs3Deidades];
}

export function getTrasfondos(supps = DEFAULT_SUPPLEMENTS) {
  const out = coreTrasfondos.map((t) => ({ ...t, source: 'core' }));
  if (supps?.cs1) out.push(...cs1Trasfondos.map(([nombre, detalle]) => ({ nombre, detalle, source: 'cs1' })));
  if (supps?.cs3) out.push(...cs3Trasfondos.map(([nombre, detalle]) => ({ nombre, detalle, source: 'cs3' })));
  return out;
}

export function getSpells(supps = DEFAULT_SUPPLEMENTS) {
  if (!supps?.cs1 && !supps?.cs3) return coreSpells;
  const base = supps?.cs1
    ? coreSpells.map((s) => {
        const brujaCircle = cs1SharedSpellCircles[s.id];
        if (!brujaCircle) return s;
        return { ...s, circulos: { ...s.circulos, bruja: brujaCircle } };
      })
    : [...coreSpells];
  if (supps?.cs1) base.push(...cs1Spells);
  if (supps?.cs3) base.push(...cs3Spells);
  return base.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

export function getMonsters(supps = DEFAULT_SUPPLEMENTS) {
  if (!supps?.cs1 && !supps?.cs2 && !supps?.cs3) return coreMonsters;
  const out = [...coreMonsters];
  if (supps?.cs1) out.push(...cs1Monsters);
  if (supps?.cs2) out.push(...cs2Monsters);
  if (supps?.cs3) out.push(...cs3Monsters);
  return out.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

export function getMagicItems(supps = DEFAULT_SUPPLEMENTS) {
  const base = coreTreasures.magic || [];
  if (!supps?.cs1 && !supps?.cs2 && !supps?.cs3) return base;
  const out = [...base];
  if (supps?.cs1) out.push(...cs1MagicItems);
  if (supps?.cs2) out.push(...cs2MagicItems);
  if (supps?.cs3) out.push(...cs3MagicItems);
  return out.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}
