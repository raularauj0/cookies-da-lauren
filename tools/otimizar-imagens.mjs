// Uso: node tools/otimizar-imagens.mjs originais site/img && node tools/tamanhos.mjs
// Gera WebP otimizados. Remove fundo claro (conectado às bordas) da torta e do logo.
import sharp from 'sharp';
import path from 'node:path';

const [dir, saida] = process.argv.slice(2);
if (!dir || !saida) throw new Error('informe: <pasta dos originais> <pasta site/img>');

const produtos = ['brigadeirudo', 'nutella-tradicional', 'nutella-ninho', 'kinder', 'red-velvet', 'darktella', 'tradicional'];

// Flood-fill a partir das bordas: pixels parecidos com a cor da borda viram transparentes.
// semSombra: também apaga cinzas claros (sombra de foto em fundo branco).
async function semFundo(entrada, largura, tolerancia, { global = false, semSombra = false } = {}) {
  const { data, info } = await sharp(entrada)
    .resize({ width: largura })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const ref = [data[0], data[1], data[2]];
  const dist = (i) => Math.max(Math.abs(data[i] - ref[0]), Math.abs(data[i + 1] - ref[1]), Math.abs(data[i + 2] - ref[2]));
  const visitado = new Uint8Array(w * h);
  const fila = [];
  if (global) for (let p = 0; p < w * h; p++) fila.push(p);
  for (let x = 0; x < w; x++) fila.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) fila.push(y * w, y * w + w - 1);
  while (fila.length) {
    const p = fila.pop();
    if (visitado[p]) continue;
    visitado[p] = 1;
    const i = p * 4;
    const d = dist(i);
    const min = Math.min(data[i], data[i + 1], data[i + 2]);
    const max = Math.max(data[i], data[i + 1], data[i + 2]);
    const sombra = semSombra && min > 135 && max - min < 34;
    if (d > tolerancia && !sombra) continue;
    // borda suave: quanto mais perto da cor do fundo, mais transparente
    data[i + 3] = sombra || d < tolerancia * 0.5 ? 0 : Math.round(255 * (d - tolerancia * 0.5) / (tolerancia * 0.5));
    const x = p % w, y = (p / w) | 0;
    if (global) continue;
    if (x > 0) fila.push(p - 1);
    if (x < w - 1) fila.push(p + 1);
    if (y > 0) fila.push(p - w);
    if (y < h - 1) fila.push(p + w);
  }
  return sharp(data, { raw: { width: w, height: h, channels: 4 } }).trim({ threshold: 1 });
}

for (const p of produtos) {
  await sharp(path.join(dir, 'produtos', `${p}.png`))
    .resize(900, 900, { fit: 'cover' })
    .webp({ quality: 78 })
    .toFile(path.join(saida, 'produtos', `${p}.webp`));
}

await (await semFundo(path.join(dir, 'produtos', 'torta-escocesa.png'), 1000, 40, { semSombra: true }))
  .webp({ quality: 80, alphaQuality: 90 })
  .toFile(path.join(saida, 'produtos', 'torta-escocesa.webp'));

const logo = await (await semFundo(path.join(dir, 'logo-lauren.png'), 800, 30, { global: true })).png().toBuffer();
await sharp(logo).webp({ quality: 85, alphaQuality: 90 }).toFile(path.join(saida, 'logo.webp'));
await sharp(logo).resize({ width: 400 }).png().toFile(path.join(saida, 'logo-og.png'));
// Só a ilustração (sem o texto), para o ícone/topo
const meta = await sharp(logo).metadata();
await sharp(logo)
  .extract({ left: 0, top: 0, width: meta.width, height: Math.round(meta.height * 0.6) })
  .trim({ threshold: 1 })
  .resize({ width: 240 })
  .webp({ quality: 85, alphaQuality: 90 })
  .toFile(path.join(saida, 'logo-icone.webp'));
await sharp(logo)
  .extract({ left: 0, top: 0, width: meta.width, height: Math.round(meta.height * 0.6) })
  .trim({ threshold: 1 })
  .resize(64, 64, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png()
  .toFile(path.join(saida, 'favicon.png'));
console.log('ok');
