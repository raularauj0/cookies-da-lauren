import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRODUTOS } from '../site/js/produtos.js';
import {
  adicionar, remover, total, formatarBRL, montarMensagem, linkWhatsApp, carregar, salvar, dentroDoHorario,
} from '../site/js/carrinho.js';

const pedido = () => adicionar(adicionar(adicionar({}, 'brigadeirudo'), 'brigadeirudo'), 'tradicional');

test('catálogo tem os 8 produtos com ids únicos', () => {
  assert.equal(PRODUTOS.length, 8);
  assert.equal(new Set(PRODUTOS.map((p) => p.id)).size, 8);
});

test('total soma preço × quantidade', () => {
  assert.equal(total(pedido(), PRODUTOS), 41.7);
});

test('formatarBRL usa vírgula e R$', () => {
  assert.equal(formatarBRL(41.7), 'R$ 41,70');
  assert.equal(formatarBRL(9.9), 'R$ 9,90');
});

test('adicionar e remover não mutam o carrinho original', () => {
  const c = {};
  adicionar(c, 'kinder');
  assert.deepEqual(c, {});
});

test('remover decrementa e apaga a chave ao chegar em 0', () => {
  const c = remover(remover(pedido(), 'tradicional'), 'brigadeirudo');
  assert.deepEqual(c, { brigadeirudo: 1 });
  assert.equal('tradicional' in c, false);
});

test('remover item ausente não quebra', () => {
  assert.deepEqual(remover({}, 'kinder'), {});
});

test('id desconhecido é ignorado no total', () => {
  assert.equal(total({ fantasma: 3, kinder: 1 }, PRODUTOS), 17.9);
});

test('mensagem lista itens, total, nome e pagamento', () => {
  const msg = montarMensagem(pedido(), PRODUTOS, { nome: 'Ana', modo: 'retirada', pagamento: 'Pix', obs: '' });
  assert.match(msg, /2x Brigadeirudo — R\$ 31,80/);
  assert.match(msg, /1x Tradicionalzão Gotas — R\$ 9,90/);
  assert.match(msg, /Total: R\$ 41,70/);
  assert.match(msg, /Nome: Ana/);
  assert.match(msg, /Retirada/);
  assert.match(msg, /Pagamento: Pix/);
  assert.doesNotMatch(msg, /Observação/);
});

test('mensagem de entrega inclui endereço e observação', () => {
  const msg = montarMensagem(pedido(), PRODUTOS, { nome: 'Ana', modo: 'entrega', endereco: 'Rua X, 10', pagamento: 'Cartão', obs: 'sem pressa' });
  assert.match(msg, /Entrega: Rua X, 10/);
  assert.match(msg, /Observação: sem pressa/);
});

test('link do WhatsApp codifica acentos e &', () => {
  const link = linkWhatsApp('Nome: José & Ana');
  assert.ok(link.startsWith('https://wa.me/5519953261046?text='));
  assert.ok(link.includes('Jos%C3%A9%20%26%20Ana'));
});

test('carregar descarta produtos que não existem mais no cardápio', () => {
  const mem = { getItem: () => '{"fantasma":3,"kinder":1}' };
  const ids = PRODUTOS.map((p) => p.id);
  assert.deepEqual(carregar(mem, ids), { kinder: 1 });
});

test('carregar/salvar usam o storage e toleram lixo', () => {
  const mem = { dados: {}, getItem(k) { return this.dados[k] ?? null; }, setItem(k, v) { this.dados[k] = v; } };
  salvar(mem, { kinder: 2 });
  assert.deepEqual(carregar(mem), { kinder: 2 });
  mem.dados['carrinho-lauren'] = '{quebrado';
  assert.deepEqual(carregar(mem), {});
  mem.dados['carrinho-lauren'] = '{"kinder":-1,"x":"a","brigadeirudo":2}';
  assert.deepEqual(carregar(mem), { brigadeirudo: 2 });
  assert.deepEqual(carregar({ getItem() { throw new Error('bloqueado'); } }), {});
});

test('dentroDoHorario: segunda a sexta, 9h30 às 17h no horário de Brasília', () => {
  const em = (iso) => dentroDoHorario(new Date(iso));
  assert.equal(em('2026-12-10T09:30:00-03:00'), true); // quinta, abrindo
  assert.equal(em('2026-12-10T16:59:00-03:00'), true);
  assert.equal(em('2026-12-10T09:29:00-03:00'), false);
  assert.equal(em('2026-12-10T17:00:00-03:00'), false);
  assert.equal(em('2026-12-12T12:00:00-03:00'), false); // sábado
  assert.equal(em('2026-12-13T12:00:00-03:00'), false); // domingo
});
