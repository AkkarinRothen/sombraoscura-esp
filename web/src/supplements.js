import { useEffect, useState } from 'react';
import { clases as coreClases, trasfondos as coreTrasfondos, armas as coreArmas } from './data';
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
];

export const DEFAULT_SUPPLEMENTS = { cs1: false, cs2: false };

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
  return out;
}

export function getAllClases() {
  return [...coreClases, ...cs1Clases, ...cs2Clases];
}

export function getArmas(supps = DEFAULT_SUPPLEMENTS) {
  return supps?.cs2 ? [...coreArmas, ...cs2Armas] : coreArmas;
}

export function getAllArmas() {
  return [...coreArmas, ...cs2Armas];
}

export function getTrasfondos(supps = DEFAULT_SUPPLEMENTS) {
  const core = coreTrasfondos.map((t) => ({ ...t, source: 'core' }));
  if (!supps?.cs1) return core;
  return [...core, ...cs1Trasfondos.map(([nombre, detalle]) => ({ nombre, detalle, source: 'cs1' }))];
}

export function getSpells(supps = DEFAULT_SUPPLEMENTS) {
  if (!supps?.cs1) return coreSpells;
  const augmentedCore = coreSpells.map((s) => {
    const brujaCircle = cs1SharedSpellCircles[s.id];
    if (!brujaCircle) return s;
    return {
      ...s,
      circulos: { ...s.circulos, bruja: brujaCircle },
    };
  });
  return [...augmentedCore, ...cs1Spells].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

export function getMonsters(supps = DEFAULT_SUPPLEMENTS) {
  const out = [...coreMonsters];
  if (supps?.cs1) out.push(...cs1Monsters);
  if (supps?.cs2) out.push(...cs2Monsters);
  if (!supps?.cs1 && !supps?.cs2) return coreMonsters;
  return out.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

export function getMagicItems(supps = DEFAULT_SUPPLEMENTS) {
  const base = coreTreasures.magic || [];
  if (!supps?.cs1 && !supps?.cs2) return base;
  const out = [...base];
  if (supps?.cs1) out.push(...cs1MagicItems);
  if (supps?.cs2) out.push(...cs2MagicItems);
  return out.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}
