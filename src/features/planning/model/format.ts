/** Texto del aviso cuando algo no cupo en la semana. */
export const formatMinutesLoad = (unplaced: number) =>
  unplaced === 0
    ? undefined
    : `${unplaced} ${unplaced === 1 ? 'tarea no cabe' : 'tareas no caben'} sin sobrecargar la semana.`
