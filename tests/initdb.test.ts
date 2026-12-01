import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

const ejecutar = (comando: string, argumentos: string[]) =>
  execFileSync(comando, argumentos, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();

const esperar = (milisegundos: number) => {
  Atomics.wait(
    new Int32Array(new SharedArrayBuffer(4)),
    0,
    0,
    milisegundos,
  );
};

test(
  'PostgreSQL inicializa el esquema y los datos de prueba sin duplicarlos',
  { timeout: 180_000 },
  (t) => {
    const dockerDisponible = spawnSync('docker', ['info'], {
      stdio: 'ignore',
    });

    if (dockerDisponible.status !== 0) {
      t.skip('Docker no está disponible o no está iniciado');
      return;
    }

    const nombreContenedor = `origen-initdb-test-${process.pid}-${Date.now()}`;
    const directorioInit = resolve(process.cwd(), 'docker/initdb');

    let contenedorCreado = false;

    try {
      ejecutar('docker', [
        'run',
        '-d',
        '--name',
        nombreContenedor,
        '-e',
        'POSTGRES_DB=origen',
        '-e',
        'POSTGRES_USER=postgres',
        '-e',
        'POSTGRES_PASSWORD=test_password',
        '-v',
        `${directorioInit}:/docker-entrypoint-initdb.d:ro`,
        'postgres:16-alpine',
      ]);

      contenedorCreado = true;

      // pg_isready puede responder antes de que terminen los scripts
      // de /docker-entrypoint-initdb.d. Por eso primero esperamos
      // el mensaje que confirma que terminó la inicialización.
      let inicializacionCompleta = false;

      for (let intento = 0; intento < 60; intento++) {
        const resultadoLogs = spawnSync(
          'docker',
          ['logs', nombreContenedor],
          { encoding: 'utf8' },
        );

        const logs = `${resultadoLogs.stdout ?? ''}\n${resultadoLogs.stderr ?? ''}`;

        if (
          logs.includes(
            'PostgreSQL init process complete; ready for start up.',
          )
        ) {
          inicializacionCompleta = true;
          break;
        }

        const estado = spawnSync(
          'docker',
          [
            'inspect',
            '-f',
            '{{.State.Running}}',
            nombreContenedor,
          ],
          { encoding: 'utf8' },
        );

        if (estado.status === 0 && estado.stdout.trim() === 'false') {
          throw new Error(
            `El contenedor terminó durante la inicialización.\n${logs}`,
          );
        }

        esperar(1000);
      }

      if (!inicializacionCompleta) {
        const resultadoLogs = spawnSync(
          'docker',
          ['logs', nombreContenedor],
          { encoding: 'utf8' },
        );

        throw new Error(
          `La inicialización no terminó a tiempo.\n${resultadoLogs.stdout ?? ''}\n${resultadoLogs.stderr ?? ''}`,
        );
      }

      // Una vez terminados los scripts, comprobamos que PostgreSQL
      // esté disponible para recibir consultas.
      let postgresListo = false;

      for (let intento = 0; intento < 30; intento++) {
        const resultado = spawnSync(
          'docker',
          [
            'exec',
            nombreContenedor,
            'pg_isready',
            '-U',
            'postgres',
            '-d',
            'origen',
          ],
          { stdio: 'ignore' },
        );

        if (resultado.status === 0) {
          postgresListo = true;
          break;
        }

        esperar(1000);
      }

      if (!postgresListo) {
        throw new Error(
          'PostgreSQL terminó la inicialización, pero no quedó disponible para conexiones.',
        );
      }

      const consultar = (sql: string) =>
        ejecutar('docker', [
          'exec',
          nombreContenedor,
          'psql',
          '-U',
          'postgres',
          '-d',
          'origen',
          '-A',
          '-t',
          '-F',
          '|',
          '-c',
          sql,
        ]);

      // Verificamos las cantidades iniciales de todas las tablas.
      const cantidades = consultar(`
        SELECT
          (SELECT COUNT(*) FROM usuarios),
          (SELECT COUNT(*) FROM productos),
          (SELECT COUNT(*) FROM mesas),
          (SELECT COUNT(*) FROM pedidos),
          (SELECT COUNT(*) FROM pedido_items),
          (SELECT COUNT(*) FROM comentarios);
      `);

      assert.equal(
        cantidades,
        '13|20|10|154|64|0',
        'La base nueva debe reproducir las cantidades de datos esperadas',
      );

      // Verificamos que se conserven los pedidos sin mesa.
      const pedidosSinMesa = consultar(`
        SELECT COUNT(*)
        FROM pedidos
        WHERE mesa_id IS NULL;
      `);

      assert.equal(
        pedidosSinMesa,
        '25',
        'Deben existir 25 pedidos sin mesa asignada',
      );

      // Verificamos que se conserven los pedidos sin ítems.
      const pedidosSinItems = consultar(`
        SELECT COUNT(*)
        FROM pedidos p
        WHERE NOT EXISTS (
          SELECT 1
          FROM pedido_items pi
          WHERE pi.pedido_id = p.id
        );
      `);

      assert.equal(
        pedidosSinItems,
        '96',
        'Deben existir 96 pedidos sin ítems',
      );

      // Verificamos que las contraseñas de los usuarios
      // estén almacenadas como hashes bcrypt.
      const usuariosConHash = consultar(`
        SELECT COUNT(*)
        FROM usuarios
        WHERE password LIKE '$2%';
      `);

      assert.equal(
        usuariosConHash,
        '13',
        'Los 13 usuarios deben conservar sus hashes bcrypt',
      );

      // Reiniciamos el contenedor para comprobar que los scripts
      // de inicialización no vuelvan a ejecutarse.
      ejecutar('docker', ['restart', nombreContenedor]);

      let postgresListoTrasReinicio = false;

      for (let intento = 0; intento < 30; intento++) {
        const resultado = spawnSync(
          'docker',
          [
            'exec',
            nombreContenedor,
            'pg_isready',
            '-U',
            'postgres',
            '-d',
            'origen',
          ],
          { stdio: 'ignore' },
        );

        if (resultado.status === 0) {
          postgresListoTrasReinicio = true;
          break;
        }

        esperar(1000);
      }

      if (!postgresListoTrasReinicio) {
        const resultadoLogs = spawnSync(
          'docker',
          ['logs', nombreContenedor],
          { encoding: 'utf8' },
        );

        throw new Error(
          `PostgreSQL no volvió a estar disponible después del reinicio.\n${resultadoLogs.stdout ?? ''}\n${resultadoLogs.stderr ?? ''}`,
        );
      }

      // Comprobamos que las cantidades sigan siendo las mismas.
      const cantidadesTrasReinicio = consultar(`
        SELECT
          (SELECT COUNT(*) FROM usuarios),
          (SELECT COUNT(*) FROM productos),
          (SELECT COUNT(*) FROM mesas),
          (SELECT COUNT(*) FROM pedidos),
          (SELECT COUNT(*) FROM pedido_items),
          (SELECT COUNT(*) FROM comentarios);
      `);

      assert.equal(
        cantidadesTrasReinicio,
        cantidades,
        'Reiniciar PostgreSQL no debe duplicar ni eliminar datos',
      );

      const pedidosSinMesaTrasReinicio = consultar(`
        SELECT COUNT(*)
        FROM pedidos
        WHERE mesa_id IS NULL;
      `);

      assert.equal(
        pedidosSinMesaTrasReinicio,
        pedidosSinMesa,
        'Los pedidos sin mesa deben mantenerse después del reinicio',
      );

      const pedidosSinItemsTrasReinicio = consultar(`
        SELECT COUNT(*)
        FROM pedidos p
        WHERE NOT EXISTS (
          SELECT 1
          FROM pedido_items pi
          WHERE pi.pedido_id = p.id
        );
      `);

      assert.equal(
        pedidosSinItemsTrasReinicio,
        pedidosSinItems,
        'Los pedidos sin ítems deben mantenerse después del reinicio',
      );
    } finally {
      // Eliminamos únicamente el contenedor temporal de esta prueba.
      // No se toca el contenedor ni el volumen de la aplicación.
      if (contenedorCreado) {
        spawnSync(
          'docker',
          ['rm', '-f', nombreContenedor],
          { stdio: 'ignore' },
        );
      }
    }
  },
);
