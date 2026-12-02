# Loja online — OMBRE (nome provisório)

Loja própria de alta moda feminina, com estética de desfile, vendendo no Canadá (CAD).

## Conceito visual
- Site todo escuro, com **fotografias realistas** (nada de desenho): passarela com refletores na abertura, modelo sob um único foco de luz e pódio redondo com três refletores para cada peça.
- As luzes "acendem" quando a foto entra na tela (com uma leve oscilação, como refletor de verdade).
- Tipografia Bodoni Moda (serifa de revista de moda) com Jost em caixa alta espaçada.
- As fotos de cena ficam em `public/img/scene/` (runway.jpg, spotlight.jpg, podium.jpg). São imagens geradas por IA no Canva, servem como cenário provisório.

## Fotos das peças
Cada produto usa a primeira foto cadastrada no painel admin. Enquanto a peça não tem foto, aparece o **pódio vazio** com "Unveiling soon".
Para o efeito ficar perfeito: fotografe a peça (no corpo ou em manequim) em **fundo preto**, com **uma luz vindo de cima**, em formato vertical (3:4).
As peças com foto entram automaticamente no "desfile" da página inicial.

## O que tem
- **Vitrine** (em inglês, para o público canadense): abertura, desfile de looks, coleção com filtros, página de produto (a peça troca de cor ao escolher a cor), sacola lateral e checkout.
- **Impostos do Canadá** calculados automaticamente por província (GST/HST/PST/QST) em `config.js`.
- **Frete**: CA$15 fixo, grátis acima de CA$150 (configurável).
- **Estoque por tamanho**: baixa automaticamente quando o pedido é pago; tamanhos esgotados ficam bloqueados.
- **Pagamentos com Stripe** (cartão, Apple Pay, Google Pay). Sem chave, roda em modo DEMO (pagamento simulado).
- **Painel admin** (`/admin.html`, em português): pedidos, status, código de rastreio, faturamento; cadastro e edição de produtos com upload de fotos.

## Rodar no seu computador
```bash
npm install
npm start
# Loja:  http://localhost:3000
# Admin: http://localhost:3000/admin.html  (senha padrão: admin123)
```

## Personalizar
- **Nome da marca, textos, e-mail, frete, categorias** → `config.js`
- **Produtos e fotos** → pelo painel admin (ou `data/products.json`)
- **Cores e fontes** → topo de `public/styles.css` (variáveis `--bg`, `--accent` etc.)

## Para vender de verdade
1. Crie uma conta no [Stripe](https://stripe.com) (aceita empresas no Canadá) e copie a *Secret key*.
2. Hospede o site (ex.: Render, Railway, Fly.io ou um VPS) com as variáveis:
   ```
   STRIPE_SECRET_KEY=sk_live_...
   ADMIN_PASSWORD=uma-senha-forte
   BASE_URL=https://www.suamarca.ca
   ```
3. Use um disco persistente para a pasta `data/` e `public/uploads/` (é onde ficam pedidos, produtos e fotos).
4. Confirme as alíquotas de imposto com seu contador e registre-se para GST/HST quando necessário.

## Próximos passos sugeridos
- E-mail de confirmação de pedido (ex.: Resend ou Postmark)
- Webhook do Stripe para confirmar pagamentos mesmo se a cliente fechar a página
- Versão em francês (obrigatória para muitas vendas no Québec)
- Banco de dados (Postgres) quando o volume crescer
