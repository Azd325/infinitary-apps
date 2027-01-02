---
title: Instalar
description: Descarregue a versão estável do Infinitary para Mac, Linux ou Windows, ou obtenha-o para iPhone e iPad na App Store.
---

Descarregue a versão estável do Infinitary para [Mac](https://getinfinitary.com/pt-pt/downloads/#macos), [Linux](https://getinfinitary.com/pt-pt/downloads/#linux) ou [Windows](https://getinfinitary.com/pt-pt/downloads/#windows).
Se quiser verificar uma descarga, compare a soma de verificação SHA-256 com a que aparece ao lado desse ficheiro na página de descargas.

## Num Mac {#on-a-mac}

Descarregue a **imagem de disco (.dmg)** para um Mac com processador Apple ou Intel.
Abra-a e arraste o Infinitary para **Aplicações**.
Se preferir o **ZIP**, abra-o e mova a app Infinitary extraída para **Aplicações**.

## No Linux {#on-linux}

Escolha o pacote **.deb** para Ubuntu ou Debian, ou o pacote **.rpm** para Fedora ou openSUSE, e abra-o com o instalador de software do seu sistema.
O openSUSE pergunta antes de instalar um pacote sem assinatura, por isso instale lá o .rpm a partir de um terminal com `sudo zypper install --allow-unsigned-rpm ./infinitary-*.rpm`.
Para Arch ou Omarchy, use a receita de pacote do Arch; para NixOS, use a receita do Nix.
Noutros sistemas Linux x64 ou ARM64, descarregue a **AppImage**, permita que seja executada como programa nas propriedades do ficheiro e depois abra-a.
Uma AppImage não consegue pedir ao seu computador que confirme a sua identidade. Por isso, ali, os usos de segredos pela sua tripulação só podem ser permitidos a partir de um telemóvel, Mac ou PC com Windows que os aprove; os pacotes .deb, .rpm e Arch confirmam-na no próprio computador.

No Linux com systemd, o Infinitary executa os programas da sua tripulação num grupo próprio. Têm uma prioridade de processador mais baixa do que o seu ambiente de trabalho e um limite de memória que deixa espaço para a app e para o ambiente de trabalho.
Quando os programas chegam a esse limite, o seu computador abranda-os, e só para um se isso não bastar; o tripulante a quem pertencia o programa fica a saber e decide o que fazer.
Sem systemd, como num contentor, esse limite não existe e, quando a memória acaba, o seu computador para um dos programas da sua tripulação antes do Infinitary.

## No Windows {#on-windows}

O Infinitary para Windows é experimental.
Descarregue o **instalador (.exe)** para um PC com Windows 11 e processador Intel ou AMD de 64 bits.
O instalador ainda não está assinado com um certificado que a Microsoft verifique, por isso o Windows não conhece o editor e avisa duas vezes antes de instalar:

1. Se o seu navegador disser que o ficheiro não é descarregado habitualmente, escolha **Manter** e depois **Manter mesmo assim**.
2. Quando o abre, o Windows diz “O Windows protegeu o seu PC”, com um editor desconhecido.
   Escolha **Mais informações** e depois **Executar mesmo assim**.

Se o Controlo de Aplicações Inteligente estiver ativado, o Windows bloqueia esta versão e não dá nenhuma forma de a executar.
Mantenha o Controlo de Aplicações Inteligente ativado e espere pela versão assinada.

O instalador instala o Infinitary só para a sua conta, adiciona-o ao menu Iniciar e abre-o.
Se o seu PC não tiver o Git for Windows, o Infinitary propõe instalá-lo na primeira abertura, porque a sua tripulação precisa dele.

O Infinitary mantém os comandos da sua tripulação sob um limite de memória que deixa espaço para a app e para o seu ambiente de trabalho.
Quando um comando pede mais memória do que esse limite, o Windows recusa-a, e o comando pode falhar com um erro de falta de memória em vez de encher a memória do seu PC. O tripulante a quem pertencia o comando fica a saber e decide o que fazer.

## Num iPhone e iPad {#on-iphone-and-ipad}

Obtenha o Infinitary para iPhone e iPad na [App Store](https://apps.apple.com/app/infinitary/id6838484382).
Veja [iPhone e iPad](/pt-pt/iphone-and-ipad/) para saber como se ligar ao seu computador.

## Do que precisa {#what-you-need}

- **Um computador.**
  Um Mac com macOS 12 ou posterior, um computador Linux com processador x64 ou ARM64, ou um PC com Windows 11 e processador x64 (experimental).
- **Uma subscrição de IA.**
  O seu imediato precisa de pelo menos uma subscrição que possa responder: Codex, Grok, Claude, Kimi Code, Copilot, OpenCode Go, OpenRouter com uma chave de API, ou Amazon Bedrock com o seu início de sessão da AWS.
- **Claude Code, para o Claude.**
  Se usa uma subscrição do Claude, instale primeiro o Claude Code nesse computador.
  O Infinitary usa o Claude Code que instalou.

## A sua primeira abertura {#your-first-launch}

1. Abra o Infinitary.
   O seu imediato dá-lhe as boas-vindas e pergunta onde deve viver.
2. Escolha **Este computador** para manter o seu imediato no computador que está a usar.
   Aparece um botão para cada fornecedor.
3. Escolha o seu fornecedor e inicie sessão da forma que ele pedir: no navegador, com um código ou com uma chave que cola.
4. Quando uma subscrição pode responder, a caixa de mensagem abre-se e o seu imediato está pronto.

Configure o seu imediato num computador que fique ligado o mais tempo possível.
Os seus outros dispositivos precisam do seu imediato acordado.
Para que viva noutro computador que fica ligado, escolha antes **Outro computador**.
Se o seu imediato já é executado noutro computador, escolha **Um que já está em execução** para o controlar a partir do computador que está a usar.
Veja [Primeira abertura](/pt-pt/first-launch/) para saber mais sobre cada opção.

Para atualizar ou remover o Infinitary mais tarde, veja [Atualizar e remover o Infinitary](/pt-pt/update-and-remove/).
Se algo não funcionar, veja [Obter ajuda](/pt-pt/get-help/).
