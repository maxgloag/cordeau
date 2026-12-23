type Ordonne = { id: string; ordre: number };

/** Même calcul que le mobile : deux créations croisées peuvent obtenir le même ordre. */
export function prochainOrdre(existants: { ordre: number }[]): number {
  return existants.reduce((max, e) => Math.max(max, e.ordre), -1) + 1;
}

/** Tri (ordre, id), comme le mobile : un doublon d'ordre garde un affichage stable. */
export function trierParOrdre<T extends Ordonne>(elements: T[]): T[] {
  return [...elements].sort(
    (a, b) => a.ordre - b.ordre || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
}
