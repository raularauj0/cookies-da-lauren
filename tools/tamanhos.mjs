// Gera as versões menores das fotos: node tools/tamanhos.mjs
// Rode sempre que trocar ou adicionar uma foto em site/img/produtos.
import sharp from 'sharp';
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../site/img/produtos');
const originais = (await readdir(dir)).filter((f) => f.endsWith('.webp') && !/-(240|480)\.webp$/.test(f));

for (const f of originais) {
  for (const largura of [240, 480]) {
    await sharp(path.join(dir, f))
      .resize({ width: largura })
      .webp({ quality: 76, alphaQuality: 90 })
      .toFile(path.join(dir, f.replace('.webp', `-${largura}.webp`)));
  }
}
console.log(`${originais.length} fotos processadas`);
