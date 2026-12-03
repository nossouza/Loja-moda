# Instruções para o Claude neste projeto

Leia também `docs/HISTORICO.md`, que tem o histórico completo das conversas e decisões.

## Como conversar
- **Sempre em português**, inclusive mensagens curtas de progresso. A pessoa usa leitura em voz alta e mensagens em inglês saem em inglês.
- Ser **franco e realista** sobre luxo, mercado, marca, preço e imagem. Foi pedido explicitamente: "não meça as palavras".
- **Decisões de tecido, caimento, modelagem e combinações são da pessoa dona da marca.** Ela tem mais de 20 anos de ofício. Dar a opinião uma vez, com o motivo, e seguir a decisão dela. Não explicar o básico de costura.
- Trabalho em conjunto: o Claude auxilia, não decide sozinho.
- Não commitar nem enviar ao GitHub sem pedido.

## Quem é a dona da marca
- Mais de 20 anos em costura e moda. Pai alfaiate e mãe costureira, referências de moda na cidade de origem (Brasil).
- Aprendeu desde criança: nó de gravata, caimento de paletó, vestido de noiva. Aos 8 anos já bordava vestidos de festa. Modelagem de paletó, blazer masculino e camisa.
- Fez vestidos de noiva e de mãe de noiva.
- Nos 10 anos antes de vir para o Canadá: teve alfaiataria própria e trabalhou na alfaiataria do pai (atendimento, organização, gestão da empresa, ajustes, montagem de camisas).
- Fundou a marca **Teodoro**, que ainda existe mas **não é mais dela**. Não usar esse nome.
- Hoje mora no Canadá e trabalha também com consultoria de imagem (Instagram `consultoriadeimagem.no`, que o Claude não consegue abrir; pedir prints).
- Em Londrina teve quadro sobre moda em dois canais de TV, deu palestras sobre imagem por anos e participou de podcast. Tinha grande reconhecimento no mercado local.
- Nunca teve uma marca de luxo, mas conhece bem o mercado. **Objetivo: transformar a experiência numa marca de luxo desejada, no Canadá.**

## Regra de anonimato (decisão da dona, muito importante)
- **A marca é a estrela, não a pessoa.** As peças devem ser desejadas antes de alguém saber quem está por trás.
- Em tudo o que for da marca (site, perfis, etiquetas, textos, imprensa): **não usar nome, rosto, Londrina, Brasil, TV, palestras, Teodoro nem o perfil `consultoriadeimagem.no`**.
- A assinatura é "uma pessoa com experiência" / o ateliê / a casa. A história pode ser contada de forma anônima.
- Algum dia, aos poucos, a história pessoal pode ser revelada. Só quando a dona decidir.
- O perfil pessoal antigo fica como está e não deve ser ligado à marca.
- A marca será **masculina e feminina**.

## A loja (este repositório)
- Node 22 + Express, dados em JSON (`data/`), vitrine em `public/` (inglês, para o público canadense), painel admin em português em `/admin.html` (senha padrão `admin123`, trocar com `ADMIN_PASSWORD`).
- Moeda CAD, impostos por província em `config.js`, Stripe com `STRIPE_SECRET_KEY` (sem chave, roda em modo demonstração).
- Rodar: `npm install` e `npm start` (porta 3000).
- Visual: site escuro, tipografia Bodoni Moda + Jost, fotos realistas que "acendem" como refletor.
- Fotos de cena em `public/img/scene/` (runway, spotlight, podium): geradas por IA no Canva, são cenário provisório.
- **Os 9 produtos em `data/products.json` são exemplos inventados** (nomes, preços e descrições). Não podem ir ao ar.
- O nome **OMBRE é provisório** e não foi verificado como marca registrada.
- Peças sem foto aparecem no pódio vazio com "Unveiling soon". Peças com foto entram no desfile da página inicial.
- Fichas técnicas ficam em `fichas/`.

## Ambiente e ferramentas
- GitHub: `nossouza/Loja-moda` (privado).
- Canva: usado para gerar imagens. O pedido (`prompt`) precisa ser as palavras da própria pessoa, sem reescrever. Os créditos acabaram em dezembro de 2026.
- Hosts liberados no ambiente: www.canva.com, media.canva.com, export-download.canva.com. O Instagram não é acessível.
- Não colocar na loja as imagens de referência que a pessoa manda (podem ser trabalho de outras marcas).
