import { LOWER_BODY_MUSCLES } from '../config/defaults'
import catalog from '../data/exercicis.json'
import hevyMapFile from '../data/mapa-hevy.json'
import type { Exercise, HevyMapEntry, Muscle } from '../types'

interface CatalogEntry {
  nom: string
  musculs: string[]
  variable: boolean
  segons_colze?: { obert: string; tancat: string }
}

/** Stable id from a name, so names can be edited later without breaking references. */
export function slugify(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export function buildMuscles(): Muscle[] {
  return catalog.musculs.map((name, order) => ({
    id: slugify(name),
    name,
    order,
    priority: false,
    hidden: false,
    region: LOWER_BODY_MUSCLES.includes(name) ? 'lower' : 'upper',
  }))
}

export function buildExercises(): Exercise[] {
  return (catalog.exercicis as CatalogEntry[]).map((entry) => ({
    id: slugify(entry.nom),
    name: entry.nom,
    muscleIds: entry.musculs.map(slugify),
    variable: entry.variable,
    ...(entry.segons_colze && {
      elbow: { open: slugify(entry.segons_colze.obert), closed: slugify(entry.segons_colze.tancat) },
    }),
    origin: 'catalog',
    archived: false,
  }))
}

const HEVY_STATUS: Record<string, HevyMapEntry['status']> = {
  ok: 'ok',
  revisar: 'review',
  no_compta: 'ignored',
  sense_equivalent: 'unmatched',
}

export function buildHevyMap(): HevyMapEntry[] {
  return hevyMapFile.mapa.map(({ hevy, cataleg, estat }) => ({
    hevyTitle: hevy,
    ...(cataleg && { exerciseId: slugify(cataleg) }),
    status: HEVY_STATUS[estat] ?? 'review',
  }))
}
