# Cookies da Lauren

Redesign do site da Cookies da Lauren, marca de cookies artesanais de Americana (SP). O cliente monta o pedido no site e envia pronto para o WhatsApp da loja, sem banco de dados e sem dados de cartão.

**[Ver o site funcionando](https://raularauj0.github.io/cookies-da-lauren/)** (demonstração: os botões de pedido abrem o WhatsApp real da loja)

![Página inicial no computador](docs/img/desktop.png)

<img src="docs/img/celular.png" alt="Página inicial no celular" width="300">

## O que o site faz

- Cardápio com carrinho salvo no navegador
- Pedido enviado como mensagem pronta no WhatsApp, com retirada ou entrega e pagamento por Pix ou cartão
- Destaque que alterna entre os sabores, com parallax e chuva de cookies
- Layout para celular e computador
- Navegação por teclado, botão para pausar animações e respeito à opção "reduzir movimento"

## Tecnologias

HTML, CSS e JavaScript puro (módulos ES), sem framework e sem etapa de build. Os testes usam o executor nativo do Node.

## Rodando localmente

```bash
node tools/servir.mjs 5173
```

Abra http://localhost:5173.

## Testes

```bash
node --test tests/
```

## Estrutura

```
site/    o site publicado (HTML, CSS, JS e imagens)
tests/   testes da lógica do carrinho
tools/   servidor local e scripts que recortam e otimizam as fotos
```

Os scripts de imagem leem as fotos originais, que não fazem parte do repositório.

## Créditos

A marca, o logo e as fotos dos produtos pertencem à Cookies da Lauren.
