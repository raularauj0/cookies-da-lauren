// Recorta o fundo das fotos (roda localmente): node tools/recortar.mjs
import { removeBackground } from '@imgly/background-removal-node';
import sharp from 'sharp';
import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const saida = path.join(raiz, 'site/img/recortes');
await mkdir(saida, { recursive: true });
const nomes = process.argv.slice(2).length ? process.argv.slice(2)
  : ['brigadeirudo', 'nutella-tradicional', 'nutella-ninho', 'kinder', 'red-velvet', 'darktella', 'tradicional'];

for (const n of nomes) {
  const png = await sharp(path.join(raiz, 'originais/produtos', `${n}.png`)).resize({ width: 1000 }).png().toBuffer();
  const blob = await removeBackground(new Blob([png], { type: 'image/png' }));
  const cortado = Buffer.from(await blob.arrayBuffer());
  // apaga resíduos quase transparentes antes de aparar
  const { data, info } = await sharp(cortado).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 3; i < data.length; i += 4) if (data[i] < 90) data[i] = 0;
  const limpo = await sharp(data, { raw: info }).png().toBuffer();
  await sharp(limpo).trim({ threshold: 1 }).resize({ width: 800, withoutEnlargement: true })
    .webp({ quality: 82, alphaQuality: 90 }).toFile(path.join(saida, `${n}.webp`));
  await sharp(path.join(saida, `${n}.webp`)).resize({ width: 400 }).webp({ quality: 82, alphaQuality: 90 })
    .toFile(path.join(saida, `${n}-400.webp`));
  console.log('ok', n);
}
