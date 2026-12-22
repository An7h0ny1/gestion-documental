/**
 * Enmascara un dato sensible antes de escribirlo en audit_event.previous_values.
 * Conserva únicamente los últimos 4 caracteres; si tiene 4 o menos, devuelve solo ****.
 */
export function maskIdentifier(value: string): string {
  return value.length <= 4 ? "****" : `****${value.slice(-4)}`;
}
