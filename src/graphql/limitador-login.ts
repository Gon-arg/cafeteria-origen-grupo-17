export interface OpcionesLimitador {
  /** Fallos permitidos dentro de la ventana antes de bloquear. */
  maximo: number;
  /** Duración de la ventana, en milisegundos. */
  ventanaMs: number;
  /** Reloj inyectable (para los tests). */
  ahora?: () => number;
}

export interface LimitadorIntentos {
  bloqueado(clave: string): boolean;
  registrarFallo(clave: string): void;
  reiniciar(clave: string): void;
}

const LIMITE_DE_CLAVES = 10_000;

/**
 * Limitador de intentos fallidos por clave (por ejemplo, IP + usuario).
 * Cuenta INTENTOS, no peticiones HTTP: se usa dentro del resolver de login.
 */
export function crearLimitadorIntentos(
  opciones: OpcionesLimitador,
): LimitadorIntentos {
  const { maximo, ventanaMs } = opciones;
  const ahora = opciones.ahora ?? Date.now;
  const fallos = new Map<string, { cantidad: number; desde: number }>();

  function vigente(
    clave: string,
  ): { cantidad: number; desde: number } | undefined {
    const registro = fallos.get(clave);
    if (!registro) return undefined;

    if (ahora() - registro.desde >= ventanaMs) {
      fallos.delete(clave);
      return undefined;
    }

    return registro;
  }

  function purgarVencidos(): void {
    for (const clave of fallos.keys()) vigente(clave);
  }

  return {
    bloqueado(clave) {
      return (vigente(clave)?.cantidad ?? 0) >= maximo;
    },

    registrarFallo(clave) {
      const registro = vigente(clave);

      if (registro) {
        registro.cantidad += 1;
        return;
      }

      // Evita que un atacante llene la memoria con claves distintas.
      if (fallos.size >= LIMITE_DE_CLAVES) purgarVencidos();

      fallos.set(clave, { cantidad: 1, desde: ahora() });
    },

    reiniciar(clave) {
      fallos.delete(clave);
    },
  };
}