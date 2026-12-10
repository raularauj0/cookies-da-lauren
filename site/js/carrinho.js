// Lógica do carrinho: funções puras (sem DOM), testadas em tests/carrinho.test.mjs.
// Carrinho = { [idProduto]: quantidade }

export const WHATSAPP = '5519953261046';
const CHAVE = 'carrinho-lauren';

export function adicionar(carrinho, id) {
  return { ...carrinho, [id]: (carrinho[id] || 0) + 1 };
}

export function remover(carrinho, id) {
  const novo = { ...carrinho };
  if (!novo[id]) return novo;
  novo[id] -= 1;
  if (novo[id] <= 0) delete novo[id];
  return novo;
}

export function itens(carrinho, produtos) {
  return produtos
    .filter((p) => carrinho[p.id] > 0)
    .map((p) => ({ produto: p, qtd: carrinho[p.id], subtotal: centavos(p.preco) * carrinho[p.id] / 100 }));
}

export function quantidade(carrinho) {
  return Object.values(carrinho).reduce((s, q) => s + q, 0);
}

export function total(carrinho, produtos) {
  return itens(carrinho, produtos).reduce((s, i) => s + centavos(i.subtotal), 0) / 100;
}

const centavos = (v) => Math.round(v * 100);

export function formatarBRL(valor) {
  return 'R$ ' + valor.toFixed(2).replace('.', ',');
}

export function montarMensagem(carrinho, produtos, { nome, modo, endereco, pagamento, obs }) {
  const linhas = ['Olá, Lauren! 🍪 Quero fazer um pedido:', ''];
  for (const { produto, qtd, subtotal } of itens(carrinho, produtos)) {
    linhas.push(`${qtd}x ${produto.nome} — ${formatarBRL(subtotal)}`);
  }
  linhas.push('', `Total: ${formatarBRL(total(carrinho, produtos))}`, '');
  linhas.push(`Nome: ${nome}`);
  linhas.push(modo === 'entrega' ? `Entrega: ${endereco}` : 'Retirada');
  linhas.push(`Pagamento: ${pagamento}`);
  if (obs && obs.trim()) linhas.push(`Observação: ${obs.trim()}`);
  return linhas.join('\n');
}

export function linkWhatsApp(mensagem) {
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensagem)}`;
}

// Segunda a sexta, 9h30 às 17h, no relógio de Americana (não no do aparelho)
export function dentroDoHorario(data = new Date()) {
  const partes = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
  }).formatToParts(data).map((p) => [p.type, p.value]));
  const minutos = Number(partes.hour) * 60 + Number(partes.minute);
  return !['Sat', 'Sun'].includes(partes.weekday) && minutos >= 9 * 60 + 30 && minutos < 17 * 60;
}

// idsValidos: se informado, descarta produtos que saíram do cardápio
export function carregar(storage, idsValidos = null) {
  try {
    const bruto = JSON.parse(storage.getItem(CHAVE) || '{}');
    const limpo = {};
    for (const [id, q] of Object.entries(bruto || {})) {
      if (idsValidos && !idsValidos.includes(id)) continue;
      if (Number.isInteger(q) && q > 0) limpo[id] = q;
    }
    return limpo;
  } catch {
    return {};
  }
}

export function salvar(storage, carrinho) {
  try {
    storage.setItem(CHAVE, JSON.stringify(carrinho));
  } catch {
    // modo privado / storage cheio: segue sem persistir
  }
}
