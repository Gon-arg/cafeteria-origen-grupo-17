import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

import config from '../config';
import { requiereSesion, requiereRol } from '../middleware/auth';

const router = express.Router();

router.use(requiereSesion, requiereRol('admin'));

const EXTENSIONES_PERMITIDAS: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
};

const TAMANO_MAXIMO = 2 * 1024 * 1024;

function detectarMime(b: Buffer): string | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (b.length >= 6 && ['GIF87a', 'GIF89a'].includes(b.subarray(0, 6).toString('ascii'))) return 'image/gif';
  if (b.length >= 12 && b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP') return 'image/webp';
  return null;
}

router.post('/', (req, res, next) => {
  try {
    const { nombre, contenidoBase64 } = req.body || {};

    if (typeof nombre !== 'string' || typeof contenidoBase64 !== 'string' || !nombre || !contenidoBase64) {
      return res.status(400).json({ error: 'Falta el archivo.' });
    }

    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(contenidoBase64)) {
      return res.status(400).json({ error: 'Contenido inválido.' });
    }

    const extension = path.extname(path.basename(nombre)).toLowerCase();
    const mimeEsperado = EXTENSIONES_PERMITIDAS[extension];

    if (!mimeEsperado) {
      return res.status(400).json({ error: 'Tipo de archivo no permitido. Solo imágenes (jpg, png, gif, webp).' });
    }

    const buffer = Buffer.from(contenidoBase64, 'base64');

    if (buffer.length === 0 || buffer.length > TAMANO_MAXIMO) {
      return res.status(413).json({ error: 'El archivo supera el tamaño máximo de 2 MB.' });
    }

    if (detectarMime(buffer) !== mimeEsperado) {
      return res.status(400).json({ error: 'El contenido no coincide con el tipo de archivo.' });
    }

    const nombreSeguro = `${crypto.randomUUID()}${extension}`;

    fs.mkdirSync(config.uploadsDir, { recursive: true });

    const destino = path.join(config.uploadsDir, nombreSeguro);
    fs.writeFileSync(destino, buffer, { flag: 'wx' });

    res.json({
      mensaje: 'Archivo subido.',
      url: `/uploads/${nombreSeguro}`,
      bytes: buffer.length,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
