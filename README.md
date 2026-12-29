# Vincelle

Loja virtual de alfaiataria feminina, com cara de aplicativo no celular e painel próprio, feita pela [Orvion Web](https://orvionweb.com).

![Página inicial da Vincelle no computador e no celular](docs/vincelle.webp)

> A Vincelle é uma marca fictícia, criada para demonstração. Nada é vendido, e clientes e pedidos dos prints são inventados.

O nome junta **vinco**, a dobra que dá o caimento da calça, com **elle**, que é ela em francês. O V da logo é a lapela de um blazer.

## Loja

### No computador

![Tela de carregamento, coleção, passagem do dia para a noite e looks completos](docs/computador-inicio.webp)

![Busca, página da peça, sacola e fechamento da compra](docs/computador-compra.webp)

### No celular

![Tela de carregamento, coleção, passagem do dia para a noite e looks, no celular](docs/celular-inicio.webp)

![Menu, busca, página da peça e pedido recebido, no celular](docs/celular-compra.webp)

- Capa com um mural de fotos em movimento, que pode ser arrastado e pausado.
- Tela de carregamento com a logo, que abre como um blazer.
- Passagem do dia para a noite, em que uma foto vira a outra conforme a rolagem.
- Looks completos: escolha um tamanho e leve as três peças de uma vez.
- Filtros por categoria, tamanho e estoque, busca, favoritos e guia de medidas.
- No celular, barra inferior com um decote em V que corre até o item atual.
- Funciona com teclado e respeita o pedido de menos movimento do aparelho.

## Área do cliente

![Conta da cliente com pedido, dados pessoais e endereços, no computador e no celular](docs/area-do-cliente.webp)

Pedidos com situação, dados pessoais e endereços. Quem compra sem criar conta acompanha o pedido pelo número e pelo e-mail.

## Painel do administrador

![Visão geral do painel com vendas e estoque, no computador e no celular](docs/painel.webp)

![Entrada do painel, produtos, preços rápidos e aparência da loja](docs/painel-telas.webp)

Vendas, pedidos, produtos, estoque, preços rápidos, importação de planilha, relatórios, e também os banners, as cores e os textos da loja. Tudo com a identidade da marca, nos modos claro e escuro.

![Lista de produtos do painel no modo escuro](docs/painel-escuro.webp)

## O que tem no projeto

- **Loja** (`apps/storefront`): Next.js 16, React 19 e Tailwind CSS 4. O visual da marca está em `src/themes/vincelle` e `src/components/editorial`.
- **Painel e API** (`apps/backend`): Medusa 2.23.2, com a marca da loja no painel.
- **Marca** (`clients/vincelle`): cores, textos, logotipo, fotos com créditos e o catálogo de demonstração.

O projeto traz também os temas Aurora, Terra e Geada, da mesma base.

## Rodar a loja

Precisa de Node.js 22.23.4 ou mais novo, Docker e Git.

```bash
cp .env.example .env
cp apps/backend/.env.template apps/backend/.env     # preencha JWT_SECRET, COOKIE_SECRET e STORE_CLIENT=vincelle
npm install
npm run infra:up                                    # Postgres, Valkey e armazenamento de imagens
npm run db:migrate -w apps/backend
STORE_CONFIG=../../clients/vincelle/store.config.json npm run setup:store -w apps/backend   # mostra a chave da loja
npm run theme:sync -w apps/backend                  # envia o tema da marca para o painel
./infra/scripts/create-admin.sh voce@exemplo.com    # no Windows: create-admin.ps1
npm run backend:dev                                 # painel em http://localhost:9000/app
```

Com o painel no ar, cadastre as 16 peças, os looks e as fotos:

```bash
ADMIN_EMAIL=voce@exemplo.com ADMIN_PASSWORD=sua-senha node clients/vincelle/catalogo.mjs
```

Copie `apps/storefront/.env.template` para `apps/storefront/.env.local`, preencha a chave que o `setup:store` mostrou e rode `npm run dev -w apps/storefront` (loja em http://localhost:8000). O pagamento que vem ligado é de teste.

Depois de publicar, rode `node aquecer.mjs https://endereco-da-loja`: ele visita as páginas e as fotos, para a primeira visita já ser rápida.

## Fotos

Fotos do Unsplash, com autoria em [clients/vincelle/CREDITOS.txt](clients/vincelle/CREDITOS.txt).
