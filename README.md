# Cobra Facil Cobranca Amiga

Transforme o Cobra Fácil em um app do Lovable com um link privado para abrir no celular. Fazendo com que apenas pessoas autorizadas por mim usem o app. Também preciso de uma página de vendas.

(Contexto: o Cobra Fácil anexado é uma página HTML feita no chat, para freelancers organizarem cobranças. Ele cadastra clientes, valores e vencimentos, mostra o que está a receber, atrasado e pago, e gera uma mensagem de cobrança pronta para o WhatsApp. O app foi idealizado para iPhone. No chat, o botão do WhatsApp não abria porque a prévia bloqueia links externos. Por isso o app precisa ter um endereço próprio.)

## Locked
- **Visual (do arquivo anexado, exato):**
  - Tema claro: bg #F3F5F8, surface #FFFFFF, ink #101828, muted #4A5565, line #D9DEE7, accent #1B5FD6 (texto sobre accent #FFFFFF), good #0B6E4F/#E0F3EA, warn #8A5300/#FDF0D5, bad #B42318/#FDE4E1.
  - Tema escuro, que segue o sistema: bg #0E1420, surface #161E2D, ink #EEF2F8, muted #A8B3C5, line #2A3548, accent #6FA0FF (texto #0B1220), good #5FD3A1/#12362A, warn #F2BD5C/#3B2C0D, bad #FF8F85/#431A17.
  - Botão WhatsApp: fundo #25D366, texto #06210F, 52px de altura, largura total, ícone SVG do WhatsApp do arquivo.
  - Fontes do Google Fonts: Space Grotesk 600/700 nos títulos e valores, Inter 400/500/600 no texto.
  - Raios de 10px nos cards e 8px nos botões e campos. Alvos de toque de no mínimo 44px.
  - Layout de uma coluna com no máximo 760px, nesta ordem: cabeçalho "Cobra Fácil" com o subtítulo; 3 totais (A receber, Atrasado em vermelho, Recebido em verde); formulário "Nova cobrança" (Cliente, Serviço, Valor (R$), Vencimento, WhatsApp do cliente (opcional)); "Sua chave Pix"; lista "Cobranças" com os filtros Todas / A vencer / Atrasadas / Pagas.
- **Fluxo de cobrança, decidido pelo usuário ("juntando as 2 coisas circuladas e dando uma certa ênfase"):**
  - Cada cobrança em aberto tem "Cobrar no WhatsApp" como botão principal.
  - Ao tocar, a mensagem abre dentro da própria cobrança, num quadro com borda accent de 2px e fundo com leve tom accent, contendo: título "💬 Mensagem de cobrança"; uma linha "Para {cliente} ({número})" ou, sem número, o aviso de que o WhatsApp vai pedir para escolher o contato; o texto editável; o botão verde "Enviar no WhatsApp"; e "Copiar mensagem".
  - Só uma mensagem fica aberta por vez. O botão do item vira "Fechar mensagem".
  - O botão verde abre wa.me/55{número}?text={texto editado}, ignorando zeros à esquerda e sem acrescentar 55 em números com mais de 11 dígitos. Sem número, abre wa.me/?text=.
  - Se a chave Pix mudar com a mensagem aberta e ainda não editada, o texto se atualiza.
  - Os textos das mensagens (a vencer / atrasada) e os demais textos devem ser os do arquivo.
  - Também ficam como estão: marcar como paga / desfazer pagamento, excluir com confirmação e "Apagar exemplos".

## Open
- **Torne real o que o arquivo só simula:**
  - Login para usar o app.
  - Só usuários autorizados pelo dono acessam. O dono precisa de um jeito simples de autorizar e remover pessoas, e quem não está autorizado vê uma tela de acesso negado.
  - Cobranças e chave Pix salvas na nuvem, separadas por usuário.
  - O app precisa funcionar bem no celular (iPhone), num endereço próprio, para o botão do WhatsApp abrir de verdade.
- **Página de vendas pública do Cobra Fácil**, no mesmo visual. Conteúdo, preço e chamada para ação ficam a seu critério, já que o usuário não definiu. Se depender de pagamento ou de outro serviço, deixe pronto até esse ponto e diga o que falta conectar.
- Estados de carregamento, lista vazia e erros. Acessibilidade.

Construa um app de verdade, funcionando, não um protótipo clicável. O arquivo anexado é a referência para visual e comportamento: leve a lógica dele para a estrutura do app em vez de colar a página inteira.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://cobra-facil-cobranca-amiga.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/c9cc8f9d-f2d7-487d-9c6a-92399b9deece).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
