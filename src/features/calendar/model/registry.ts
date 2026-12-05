/**
 * Registro de columnas de día montadas → permite calcular la hora de destino
 * con la posición REAL en pantalla (incluye el scroll de la rejilla).
 */
const columns = new Map<string, HTMLElement>()

export const columnRegistry = {
  set(day: string, el: HTMLElement | null) {
    if (el) columns.set(day, el)
    else columns.delete(day)
  },
  get: (day: string) => columns.get(day),
}
