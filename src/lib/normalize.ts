/**
 * Normalización para el MVP de búsqueda: minúsculas sin tildes.
 * La búsqueda aproximada se incorpora en la Fase 11.
 */
export function normalizeSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}
