import { spawn } from 'node:child_process';

/**
 * Formato válido de host: letras, números, puntos y guiones.
 * No puede empezar ni terminar con "-" (evita que se tome como opción de ping).
 */
export const HOST_VALIDO = /^[a-zA-Z0-9]([a-zA-Z0-9.-]{0,251}[a-zA-Z0-9])?$/;

/** Lista blanca: solo se puede hacer ping a estos destinos conocidos. */
const HOSTS_PERMITIDOS: readonly string[] = [
  'localhost',
  '127.0.0.1',
  'google.com',
  'cloudflare.com',
  '1.1.1.1',
  '8.8.8.8',
];

export function esHostPermitido(host: string): boolean {
  return HOSTS_PERMITIDOS.includes(host.toLowerCase());
}

/**
 * Hace ping al host indicado y devuelve true si respondió.
 *
 * El host se vuelve a validar acá (formato y lista blanca) aunque el resolver
 * ya lo haya hecho: esta función es la que ejecuta un proceso, así que no
 * confía en quien la llama. Se usa spawn con argumentos separados y
 * shell:false: el host viaja como un único argumento y nunca pasa por un
 * intérprete de comandos.
 */
export function hacerPing(host: string): Promise<boolean> {
  if (!HOST_VALIDO.test(host) || !esHostPermitido(host)) {
    return Promise.reject(new Error('Host no permitido.'));
  }

  return new Promise((resolver) => {
    const proceso = spawn('ping', ['-c', '1', host], {
      shell: false,
      timeout: 15000,
      stdio: 'ignore',
    });

    proceso.on('error', () => resolver(false));
    proceso.on('close', (codigo) => resolver(codigo === 0));
  });
}