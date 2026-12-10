// Cookie em destaque trocando de sabor, parallax, fila saltitando e chuva de cookies.

// Foto sem fundo, gerada por tools/recortar.mjs
export const recorte = (p, largura) =>
  p.img.replace('produtos/', 'recortes/').replace('.webp', largura ? `-${largura}.webp` : '.webp');

const INTERVALO = 3500;

export function iniciarAnimacoes(produtos, { formatarBRL, desenharQtd }) {
  const cookies = produtos.filter((p) => p.grupo !== 'novidade');
  const hero = document.querySelector('[data-hero]');
  const palco = hero.querySelector('[data-palco]');
  const caixaSabor = hero.querySelector('[data-sabor]');
  const nome = hero.querySelector('[data-sabor-nome]');
  const preco = hero.querySelector('[data-sabor-preco]');
  const qtd = hero.querySelector('[data-sabor-qtd]');
  const pontos = hero.querySelector('.sabor__pontos');
  const pausa = hero.querySelector('[data-pausa]');
  const pausas = document.querySelectorAll('[data-pausa]'); // destaque e "Peça agora"
  const poucoMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');

  // ---------- Troca de sabores ----------
  const inicial = palco.querySelector('img');
  const fotos = cookies.map((p, i) => {
    if (i === 0) return inicial;
    const img = new Image();
    img.src = recorte(p);
    img.alt = `Cookie ${p.nome}`;
    palco.append(img);
    return img;
  });
  const botoes = cookies.map((p, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ponto';
    b.setAttribute('aria-label', `Mostrar ${p.nome}`);
    b.innerHTML = `<img src="${recorte(p, 400)}" alt="" width="40" height="40">`;
    b.addEventListener('click', () => { mostrar(i); pausar(true); });
    pontos.insertBefore(b, pausa);
    return b;
  });

  let atual = 0;
  function mostrar(i) {
    if (i !== atual) {
      fotos.forEach((f) => f.classList.remove('saiu'));
      fotos[atual].classList.replace('ativo', 'saiu');
      fotos[i].classList.add('ativo');
      atual = i;
    }
    const p = cookies[i];
    nome.textContent = p.nome;
    preco.textContent = formatarBRL(p.preco);
    qtd.dataset.qtd = p.id;
    desenharQtd(qtd);
    botoes.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
  }
  mostrar(0);

  let pausado = false;
  function pausar(valor) {
    pausado = valor;
    document.body.classList.toggle('pausado', valor);
    pausas.forEach((b) => b.setAttribute('aria-label', valor ? 'Continuar animações' : 'Pausar animações'));
  }
  pausas.forEach((b) => b.addEventListener('click', () => pausar(!pausado)));

  let heroVisivel = true;
  new IntersectionObserver(([e]) => { heroVisivel = e.isIntersecting; }).observe(hero);

  // No toque não existe "mouse em cima": encostou no destaque, o sabor fica parado por um tempo
  let tocadoAte = 0;
  caixaSabor.addEventListener('pointerdown', () => { tocadoAte = Date.now() + 15000; });

  setInterval(() => {
    // não troca enquanto a pessoa está mexendo no destaque, para não adicionar o sabor errado
    const mexendo = caixaSabor.matches(':hover') || caixaSabor.contains(document.activeElement)
      || Date.now() < tocadoAte;
    if (pausado || mexendo || !heroVisivel || document.hidden || poucoMovimento.matches) return;
    mostrar((atual + 1) % cookies.length);
  }, INTERVALO);

  // ---------- Parallax ----------
  let pedido = false;
  let mx = 0;
  let my = 0;
  function aplicar() {
    pedido = false;
    const parado = poucoMovimento.matches || pausado;
    hero.style.setProperty('--rolagem', parado ? 0 : Math.min(window.scrollY, hero.offsetHeight));
    hero.style.setProperty('--mx', parado ? 0 : mx.toFixed(3));
    hero.style.setProperty('--my', parado ? 0 : my.toFixed(3));
  }
  const agendar = () => { if (!pedido) { pedido = true; requestAnimationFrame(aplicar); } };
  window.addEventListener('scroll', agendar, { passive: true });
  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    mx = (e.clientX / window.innerWidth) * 2 - 1;
    my = (e.clientY / window.innerHeight) * 2 - 1;
    agendar();
  });

  // ---------- Fila saltitando ----------
  // Duas metades iguais para o giro não ter emenda. Cada metade repete os sabores
  // 3 vezes para ser mais larga que a tela (até 4K), senão sobra um buraco no fim.
  const metade = [...cookies, ...cookies, ...cookies];
  const fila = [...metade, ...metade];
  const PULOS = [14, 26, 8, 22, 30, 12, 24]; // altura do pulo de cada sabor (30 é o máximo que cabe na barra)
  document.querySelector('[data-pulantes]').innerHTML = fila.map((p, i) => `
    <div class="pulante" style="--i:${i % cookies.length};--alto:${PULOS[i % cookies.length % PULOS.length]}px">
      <div class="pulante__corpo"><img src="${recorte(p, 400)}" alt="" width="400" height="400"></div>
      <div class="pulante__sombra"></div>
    </div>`).join('');

  // ---------- Chuva de cookies (só se mexe quando a área está na tela) ----------
  const chuva = document.querySelector('[data-chuva]');
  const gotas = window.matchMedia('(max-width: 600px)').matches ? 8 : 16;
  chuva.innerHTML = Array.from({ length: gotas }, (_, i) => {
    const p = cookies[i % cookies.length];
    const x = ((i * 7) % gotas) / gotas * 100; // espalha sem amontoar vizinhos
    const tamanho = 44 + ((i * 29) % 60);
    const duracao = 11 - (tamanho - 44) / 12 + (i % 3); // os maiores caem mais rápido
    const atraso = -((i * 0.618) % 1) * duracao; // já começa chovendo
    const repouso = (i * 37) % 84; // posição quando a pessoa pede menos movimento
    return `<div class="gota" style="--x:${x.toFixed(1)}%;--t:${tamanho}px;--d:${duracao.toFixed(1)}s;--a:${atraso.toFixed(1)}s;--y:${repouso}%">
      <img src="${recorte(p, 400)}" alt="" width="400" height="400" loading="lazy"></div>`;
  }).join('');
  new IntersectionObserver(([e]) => { chuva.classList.toggle('caindo', e.isIntersecting); })
    .observe(chuva.parentElement);
}
