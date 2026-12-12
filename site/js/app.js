// Liga o cardápio e o carrinho à página.
import { PRODUTOS } from './produtos.js';
import {
  adicionar, remover, itens, quantidade, total, formatarBRL,
  montarMensagem, linkWhatsApp, carregar, salvar, dentroDoHorario,
} from './carrinho.js';
import { iniciarAnimacoes, recorte } from './animacoes.js';

const $ = (sel, raiz = document) => raiz.querySelector(sel);
const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];
const porId = Object.fromEntries(PRODUTOS.map((p) => [p.id, p]));

// localStorage pode lançar erro em alguns navegadores/modos privados
const armazenamento = (() => {
  try { return window.localStorage; } catch { return { getItem: () => null, setItem() {} }; }
})();

let carrinho = carregar(armazenamento, PRODUTOS.map((p) => p.id));
let ultimoFoco = null;

// Versão menor da foto, gerada por tools/tamanhos.mjs
const menor = (img, largura) => img.replace('.webp', `-${largura}.webp`);

// ---------- Cardápio ----------
function cardCookie(p) {
  const li = document.createElement('li');
  const novo = p.grupo === 'novidade';
  li.className = novo ? 'cookie cookie--novo' : 'cookie';
  const foto = novo
    ? `<span class="selo">Novidade</span>
    <img class="recorte" src="${menor(p.img, 480)}" alt="${p.nome} na embalagem laranja e dourada" width="480" height="350" loading="lazy">`
    : `<img class="recorte" src="${recorte(p, 400)}" alt="Cookie ${p.nome}" width="400" height="400" loading="lazy">`;
  li.innerHTML = `
    ${foto}
    <h4></h4>
    <p></p>
    <div class="cookie__compra">
      <span class="preco">${formatarBRL(p.preco)}</span>
      <div class="qtd" data-qtd="${p.id}"></div>
    </div>`;
  $('h4', li).textContent = p.nome;
  $('p', li).textContent = p.descricao;
  return li;
}

for (const grupo of ['120g', '90g', 'novidade']) {
  const lista = $(`[data-lista="${grupo}"]`);
  PRODUTOS.filter((p) => p.grupo === grupo).forEach((p) => lista.append(cardCookie(p)));
}

// ---------- Posts do Instagram passando ----------
// Para usar outro post: troque a foto, a legenda ou o link aqui.
// os mais vistos e curtidos do perfil em 12/2026
const posts = [
  ['recheio', 'reel/Ddo57J5hDg8', 'Olha esse recheio', 'Cookie aberto com recheio escorrendo'],
  ['kinder', 'p/DexBi6igBui', 'Kinder Bueno', 'Cookie com um pedaço de Kinder Bueno por cima'],
  ['sabores', 'reel/DNysJ-yXjPJ', 'Cada um de um jeito', 'Seis cookies de sabores diferentes em uma tábua'],
  ['gotas', 'p/DeMnzuRAKQP', 'Chocolate do começo ao fim', 'Cookie com gotas e granulado de chocolate em um prato'],
  ['fornada', 'reel/DLu7W-bspk6', 'Fornada saindo', 'Cookies recheados em uma bancada'],
  ['prato', 'p/DW36IJyjQn9', 'Escuro ou tradicional?', 'Dois cookies em um prato, um de chocolate e um tradicional'],
  ['saquinhos', 'p/DXO-Ye2DeEo', 'Embalados um a um', 'Três cookies em saquinhos transparentes'],
].map(([foto, caminho, legenda, alt]) => ({
  foto: `img/insta/${foto}.webp`,
  legenda,
  alt: alt.replaceAll('"', '&quot;'),
  link: `https://www.instagram.com/${caminho}/`,
}));
// a lista vai duas vezes para o movimento não ter fim; a cópia fica fora do teclado e do leitor de tela
$('[data-insta]').innerHTML = [...posts, ...posts].map((post, i) => {
  const copia = i >= posts.length;
  return `
  <li class="post"${copia ? ' aria-hidden="true"' : ''}>
    <a href="${post.link}" target="_blank" rel="noopener"${copia ? ' tabindex="-1"' : ''}>
      <span class="post__topo"><img src="img/logo-icone.webp" alt="" width="34" height="34" loading="lazy">cookies.dalauren</span>
      <img class="post__foto" src="${post.foto}" alt="${post.alt}" width="480" height="480" loading="lazy">
      <span class="post__legenda">${post.legenda}</span>
    </a>
  </li>`;
}).join('');

// Mini cookies do rodapé, um de cada sabor
for (const p of PRODUTOS.filter((x) => x.grupo !== 'novidade')) {
  const img = new Image(72, 72);
  img.loading = 'lazy';
  img.alt = '';
  img.src = recorte(p, 400);
  $('[data-rodape-cookies]').append(img);
}

// Filtros 120 g / 90 g
$$('[data-filtro]').forEach((botao) => {
  botao.addEventListener('click', () => {
    const f = botao.dataset.filtro;
    $$('[data-filtro]').forEach((b) => b.setAttribute('aria-pressed', String(b === botao)));
    $$('[data-grupo]').forEach((g) => { g.hidden = f !== 'todos' && g.dataset.grupo !== f; });
  });
});

// Seletor de quantidade: "Adicionar" vira "− 1 +"
function desenharQtd(el) {
  const id = el.dataset.qtd;
  const p = porId[id];
  const q = carrinho[id] || 0;
  if (q === 0) {
    el.innerHTML = `<button type="button" class="qtd__add" data-acao="mais" data-id="${id}" aria-label="Adicionar ${p.nome} ao pedido">Adicionar</button>`;
  } else {
    el.innerHTML = `
      <div class="qtd__grupo">
        <button type="button" data-acao="menos" data-id="${id}" aria-label="Tirar um ${p.nome}">−</button>
        <output aria-live="off" aria-label="Quantidade de ${p.nome}">${q}</output>
        <button type="button" data-acao="mais" data-id="${id}" aria-label="Mais um ${p.nome}">+</button>
      </div>`;
  }
}

// ---------- Carrinho ----------
const painel = $('#carrinho');
const fundo = $('.carrinho-fundo');
const form = $('[data-form]');
const enviar = $('[data-enviar]');
const erro = $('[data-erro]');

function desenharCarrinho() {
  const lista = itens(carrinho, PRODUTOS);
  const vazio = lista.length === 0;
  $('[data-vazio]').hidden = !vazio;
  form.hidden = vazio;
  enviar.disabled = vazio;
  $('[data-total]').textContent = formatarBRL(total(carrinho, PRODUTOS));

  const ul = $('[data-itens]');
  ul.innerHTML = '';
  for (const { produto, qtd, subtotal } of lista) {
    const li = document.createElement('li');
    li.className = 'item';
    li.innerHTML = `
      <img class="${produto.grupo === 'novidade' ? 'inteira' : ''}" src="${menor(produto.img, 240)}" alt="" width="56" height="56">
      <div><div class="item__nome"></div><div class="item__preco"><span>${qtd} × ${formatarBRL(produto.preco)}</span>${qtd > 1 ? `<span>= ${formatarBRL(subtotal)}</span>` : ''}</div></div>
      <div class="qtd" data-qtd="${produto.id}"></div>`;
    $('.item__nome', li).textContent = produto.nome;
    ul.append(li);
  }
}

function atualizar({ pulo = false } = {}) {
  salvar(armazenamento, carrinho);
  desenharCarrinho(); // cria os itens do carrinho antes de desenhar todos os seletores
  $$('[data-qtd]').forEach(desenharQtd);
  const n = quantidade(carrinho);
  const contador = $('[data-contador]');
  contador.textContent = n;
  contador.setAttribute('aria-label', `${n} ${n === 1 ? 'item' : 'itens'} no pedido`);
  if (pulo) { contador.classList.remove('pulo'); void contador.offsetWidth; contador.classList.add('pulo'); }
  // barra do celular
  const temItens = n > 0;
  $('.barra-movel [data-abrir-carrinho]').hidden = !temItens;
  $('[data-barra-cardapio]').hidden = temItens;
  const resumo = `Ver pedido (${n}) · ${formatarBRL(total(carrinho, PRODUTOS))}`;
  $('[data-barra-resumo]').textContent = resumo;
  // área "Peça agora"
  $('[data-peca-vazio]').hidden = temItens;
  $('[data-peca-cheio]').hidden = !temItens;
  $('[data-peca-resumo]').textContent = resumo;
}

// Avisa o leitor de tela. A região fica fora dos botões, que são redesenhados.
function anunciar(id) {
  const regiao = $(painel.classList.contains('aberto') ? '[data-anuncio-carrinho]' : '[data-anuncio]');
  const q = carrinho[id] || 0;
  regiao.textContent = `${porId[id].nome}: ${q} no pedido. Total ${formatarBRL(total(carrinho, PRODUTOS))}.`;
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-acao]');
  if (!b) return;
  const { acao, id } = b.dataset;
  const antes = carrinho[id] || 0;
  const caixa = b.closest('[data-qtd]');
  carrinho = acao === 'mais' ? adicionar(carrinho, id) : remover(carrinho, id);
  atualizar({ pulo: acao === 'mais' });
  anunciar(id);
  // tirou o último de um sabor dentro do pedido: dá para voltar atrás
  // (os itens do pedido são redesenhados, então o seletor clicado sai da página)
  removido = acao === 'menos' && antes === 1 && !caixa.isConnected ? id : null;
  mostrarDesfazer();
  // mantém o foco no controle certo depois de redesenhar
  // cards e destaque continuam na página; itens do carrinho são recriados
  const raiz = caixa.isConnected ? document : painel;
  const alvo = (caixa.isConnected && ($(`[data-acao="${acao}"]`, caixa) || $('button', caixa)))
    || $(`[data-qtd="${id}"] [data-acao="${acao}"]`, raiz)
    || $(`[data-qtd="${id}"] button`, raiz)
    || (raiz === painel && ($('.item [data-acao]', painel) || $('.fechar', painel)));
  if (alvo && (antes > 0 || acao === 'mais')) alvo.focus();
});

// ---------- Desfazer ----------
let removido = null;
function mostrarDesfazer() {
  $('[data-desfazer]').hidden = !removido;
  if (removido) $('[data-desfazer-texto]').textContent = `${porId[removido].nome} saiu do pedido.`;
}
$('[data-desfazer-botao]').addEventListener('click', () => {
  const id = removido;
  removido = null;
  carrinho = adicionar(carrinho, id);
  atualizar();
  mostrarDesfazer();
  anunciar(id);
  $(`[data-qtd="${id}"] button`, painel).focus();
});

// Enquanto o pedido está aberto, o resto da página fica inacessível (modal)
const fora = [$('.topo'), $('main'), $('.rodape'), $('.barra-movel')];

function abrirCarrinho() {
  ultimoFoco = document.activeElement;
  $('[data-fora-horario]').hidden = dentroDoHorario();
  painel.inert = false;
  painel.setAttribute('aria-hidden', 'false');
  painel.classList.add('aberto');
  fundo.hidden = false;
  fora.forEach((el) => { el.inert = true; });
  document.body.style.overflow = 'hidden';
  $$('[aria-controls="carrinho"]').forEach((b) => b.setAttribute('aria-expanded', 'true'));
  $('.fechar', painel).focus();
}
function fecharCarrinho() {
  painel.classList.remove('aberto');
  painel.setAttribute('aria-hidden', 'true');
  painel.inert = true;
  fundo.hidden = true;
  fora.forEach((el) => { el.inert = false; });
  document.body.style.overflow = '';
  $$('[aria-controls="carrinho"]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  const volta = ultimoFoco && ultimoFoco.offsetParent ? ultimoFoco : $('.botao-carrinho');
  volta.focus();
}
$$('[data-abrir-carrinho]').forEach((b) => b.addEventListener('click', abrirCarrinho));
$$('[data-fechar-carrinho]').forEach((b) => b.addEventListener('click', fecharCarrinho));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && painel.classList.contains('aberto')) fecharCarrinho(); });

// Endereço só aparece para entrega
form.addEventListener('change', () => {
  const entrega = form.modo.value === 'entrega';
  $$('[data-campo-endereco]').forEach((el) => { el.hidden = !entrega; });
  $('[data-dica-retirada]').hidden = entrega;
  $('[data-total-rotulo]').textContent = entrega ? 'Total sem a taxa de entrega' : 'Total';
  form.endereco.required = entrega;
});

// Nome e endereço ficam guardados no aparelho para o próximo pedido
const CHAVE_CLIENTE = 'cliente-lauren';
try {
  const salvo = JSON.parse(armazenamento.getItem(CHAVE_CLIENTE) || '{}');
  form.nome.value = salvo.nome || '';
  form.endereco.value = salvo.endereco || '';
} catch { /* dado estragado: começa em branco */ }
form.addEventListener('input', () => {
  try {
    armazenamento.setItem(CHAVE_CLIENTE, JSON.stringify({ nome: form.nome.value, endereco: form.endereco.value }));
  } catch { /* modo privado: segue sem guardar */ }
});

enviar.addEventListener('click', () => {
  const dados = {
    nome: form.nome.value.trim(),
    modo: form.modo.value,
    endereco: form.endereco.value.trim(),
    pagamento: form.pagamento.value,
    obs: form.obs.value,
  };
  limparErro();
  if (!dados.nome) { mostrarErro(form.nome, 'Coloque seu nome pra gente saber de quem é o pedido.'); return; }
  if (dados.modo === 'entrega' && !dados.endereco) { mostrarErro(form.endereco, 'Coloque o endereço com bairro pra gente combinar a entrega.'); return; }
  // Mesma aba: funciona também no navegador interno do Instagram, que bloqueia popups.
  // O carrinho fica salvo, então voltar ao site não perde nada.
  mensagem = montarMensagem(carrinho, PRODUTOS, dados);
  $('[data-reserva]').hidden = false; // se o WhatsApp não abrir, dá para copiar
  location.href = linkWhatsApp(mensagem);
});

let mensagem = '';
$('[data-copiar]').addEventListener('click', async (e) => {
  try {
    await navigator.clipboard.writeText(mensagem);
    e.target.textContent = 'Pedido copiado';
  } catch {
    e.target.textContent = 'Não deu para copiar';
  }
});

// Menu do celular fecha ao escolher uma seção ou tocar fora
const menuMovel = $('[data-menu-movel]');
document.addEventListener('click', (e) => {
  if (menuMovel.open && (!menuMovel.contains(e.target) || e.target.closest('a'))) menuMovel.open = false;
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menuMovel.open) { menuMovel.open = false; $('summary', menuMovel).focus(); }
});
form.addEventListener('input', limparErro);

function mostrarErro(campo, texto) {
  campo.closest('label').after(erro); // o aviso fica colado no campo, não no fim do formulário
  erro.textContent = texto;
  campo.setAttribute('aria-invalid', 'true');
  campo.setAttribute('aria-describedby', erro.id);
  campo.focus();
}
function limparErro() {
  erro.textContent = '';
  $$('[aria-invalid]', form).forEach((c) => { c.removeAttribute('aria-invalid'); c.removeAttribute('aria-describedby'); });
}

atualizar();
iniciarAnimacoes(PRODUTOS, { formatarBRL, desenharQtd });
