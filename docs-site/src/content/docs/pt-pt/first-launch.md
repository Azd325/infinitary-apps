---
title: Primeira abertura
description: O que o Infinitary mostra na primeira vez que o abre, como escolher onde o seu imediato vive, como ligar uma subscrição e como adicionar o seu primeiro projeto.
---

Antes de começar, veja [aquilo de que precisa](/pt-pt/install/).
Esta página acompanha a primeira vez que abre o Infinitary e o que muda depois disso.

## O que a janela mostra {#what-the-window-shows}

Na primeira vez que abre o Infinitary, o seu imediato recebe-o no meio da janela.
Por baixo lê-se **Bem-vindo a bordo do Infinitary, capitão**, com uma frase do seu imediato:

> Sou o seu imediato.
> Vou ajudá-lo a gerir o resto da tripulação.

Depois, o seu imediato pergunta onde deve viver:

> Onde devo viver?
> Escolha um computador que fique ligado o máximo de tempo possível.

Seguem-se três opções, cada uma a dizer o que faz:

- **Este computador**: inicia sessão numa subscrição no computador que está a usar, e o seu imediato vive e trabalha aí.
- **Outro computador**: o seu imediato é executado noutro computador, e controla-o a partir deste.
- **Um que já está em execução**: liga-se a um imediato que já está em execução noutro computador e controla-o a partir daqui.

<img class="picture-dark" src="/pictures/first-launch-dark.webp" alt="A primeira abertura: o imediato no meio da janela, as palavras de boas-vindas, a pergunta sobre onde deve viver e as três opções Este computador, Outro computador e Um que já está em execução." width="995" height="650" />
<img class="picture-light" src="/pictures/first-launch-light.webp" alt="A primeira abertura: o imediato no meio da janela, as palavras de boas-vindas, a pergunta sobre onde deve viver e as três opções Este computador, Outro computador e Um que já está em execução." width="995" height="650" />

Escolha uma opção para a abrir.
Com o teclado, Tab chega a cada opção, as setas passam de uma para outra, e Enter ou Espaço abre uma delas.
**‹ Onde vivo**, por cima de uma opção aberta, leva-o de volta às três.
Por baixo das opções, o seu imediato diz que pode mudá-lo para outro computador mais tarde, em Definições → Dispositivos.

A caixa de mensagem ainda não está no ecrã; aparece depois de ligar uma subscrição.
Nada mais funciona até uma subscrição poder responder ao seu imediato.

### Num computador que a sua organização gere {#on-a-computer-your-organization-manages}

Num computador que a sua organização gere, a primeira abertura pode oferecer menos de três opções.

Se a sua organização desativou o acesso remoto, **Este computador** é a única opção.
Por baixo, em vez da linha sobre mudar o seu imediato mais tarde, a linha da sua organização diz:

> Definido pela sua organização · Ligações de outros dispositivos: Desativadas.
> Só a janela e a linha de comando deste computador alcançam o seu imediato.

<img class="picture-dark" src="/pictures/first-launch-remote-off-dark.webp" alt="A primeira abertura num computador gerido: o imediato, as suas palavras de boas-vindas e a pergunta sobre onde deve viver, por cima de uma única opção, Este computador, com a linha Definido pela sua organização · Ligações de outros dispositivos: Desativadas por baixo." width="924" height="497" />
<img class="picture-light" src="/pictures/first-launch-remote-off-light.webp" alt="A primeira abertura num computador gerido: o imediato, as suas palavras de boas-vindas e a pergunta sobre onde deve viver, por cima de uma única opção, Este computador, com a linha Definido pela sua organização · Ligações de outros dispositivos: Desativadas por baixo." width="924" height="497" />

Se a sua organização permitir só alguns tipos de ligação, a primeira abertura oferece as opções que esses tipos permitem.
**Este computador** é sempre oferecido.
**Outro computador** e **Um que já está em execução** só são oferecidos quando a sua organização permite as janelas de outros computadores.
A linha sobre mudar o seu imediato mais tarde só aparece quando a sua organização permite trabalho noutros computadores.
Quando falta uma opção ou essa linha, a linha da sua organização indica os tipos permitidos.

## Ligar uma subscrição {#connect-a-subscription}

Escolha **Este computador** para manter o seu imediato no computador que está a usar.
Aparece um botão para cada fornecedor que o seu imediato pode usar: Codex, Grok, Claude, Kimi Code, Copilot, OpenCode Go, OpenRouter, Amazon Bedrock e API personalizada.

1. Escolha o botão do seu fornecedor.
2. Inicie sessão da forma que esse fornecedor pedir.
   Alguns abrem a página de início de sessão no seu navegador.
   O Copilot e o Kimi Code mostram um código: prima **Copiar código** e depois introduza-o no site do fornecedor.
   O OpenRouter aceita uma chave de API que cole.
   O OpenCode Go aceita a chave que colar da OpenCode Console.
   Com o Amazon Bedrock, escolha uma região e use um perfil da AWS no computador que está a usar, ou cole uma chave de API do Bedrock.
   Um fornecedor que ofereça as duas opções pergunta se quer **Iniciar sessão no navegador** ou colar uma **Chave de API**.
3. Espere enquanto a janela diz que está a ligar.
   Quando a subscrição pode responder, o ecrã de boas-vindas desvanece-se e a caixa de mensagem abre.

Se usar o Claude, o Infinitary usa o Claude Code que instalou no computador onde o seu imediato vive.
Sem ele, o botão do Claude diz que instale primeiro o Claude Code.

Se uma subscrição estiver ligada mas ainda não puder responder, a janela mostra **Configure o seu imediato neste computador**, abre em Este computador e diz o que ainda falta.

## Configurar noutro computador {#set-it-up-on-another-computer}

Escolha **Outro computador** para que o seu imediato viva num computador que fica ligado, como um computador de secretária ou um servidor, enquanto o controla a partir deste.
A janela mostra **Configure-me noutro computador**.

1. Escreva a conta e o computador tal como inicia sessão nele por SSH, como `you@mini.local`, e a porta, se não for a 22.
   O Início de sessão remoto tem de estar ativado lá; no Linux, o servidor SSH.
   Os computadores da mesma rede aparecem em **Nesta rede**, para poder escolher um.
2. Prima **Continuar**.

O Infinitary configura então o seu imediato lá, um passo de cada vez, por baixo de “A configurar o seu imediato em” e do nome desse computador:

1. **Ler a chave SSH dele**: mostra a linha da chave do computador e pede-lhe que a confirme antes de iniciar sessão.
2. **Iniciar sessão com a sua chave SSH**: se o computador não aceitar a sua chave, pede uma vez a palavra-passe dessa conta.
3. **Verificar o sistema dele**.
4. **Enviar o Infinitary**.
5. **Iniciar o seu imediato lá**, para que volte a arrancar depois de cada reinício.
6. **Ligar a partir daqui**.
7. **Ligar uma subscrição para ele**.

Cada passo concluído diz o que encontrou.
Se um passo parar, diz o que o fez parar e o que tentar, com **Perguntar outra vez**, **Configurar com comandos** e **Voltar**.
Se o Infinitary já estiver em execução lá, oferece **Ligar-se antes a ele**.
Quando um computador Linux inicia a sua sessão como root, o Infinitary oferece-se para criar lá uma conta comum chamada `infinitary` para o seu imediato, porque o Infinitary não funciona como root.
**Cancelar** para no passo seguinte; se o seu imediato ainda não tiver arrancado lá, a cópia do Infinitary que foi enviada é eliminada.

Depois de se ligar, esta janela mostra o imediato desse computador.
Mostra **Ligue uma subscrição para começar**: escolha um fornecedor e inicie sessão a partir daqui, como em [Ligar uma subscrição](#connect-a-subscription).

### Com comandos {#with-commands}

**Configurar com comandos** mostra a mesma configuração como comandos para executar no outro computador:

1. Instale o Infinitary lá.
2. Inicie lá o seu imediato:

   ```sh
   infinitary start-at-boot
   ```

3. Crie lá um link para o computador que está a usar:

   ```sh
   infinitary link
   ```

4. Cole aqui o link que o comando mostrar: prima **Colar o link**.

Cada comando tem o seu próprio **Copiar**.
Num Mac, escreva `/Applications/Infinitary.app/Contents/MacOS/Infinitary` em vez de `infinitary`.
Veja [Um computador sem ecrã](/pt-pt/a-computer-with-no-screen/) para um servidor que só alcance por SSH.

## Se o seu imediato já vive noutro computador {#if-your-first-mate-already-lives-on-another-computer}

Escolha **Um que já está em execução**.
Um grupo diz “O seu imediato está noutro computador” e oferece estas formas de se ligar:

- **Configurar a partir do computador do seu imediato**, num Mac ou num computador Linux x64 ou ARM64, vem primeiro.
  Mostra o endereço do computador que está a usar, para o escrever no computador onde o seu imediato vive.
  Assim que esse computador adicionar este, esta janela abre o seu imediato automaticamente, desde que ainda nada tenha sido configurado nela, como um início de sessão ou um projeto.
- **Colar o link**: cole um link criado no computador onde o seu imediato vive, em Definições → Dispositivos ou pedindo ao seu imediato, e depois prima **Continuar**.
- **Ligar-se pelo endereço**: escreva o endereço com que inicia sessão nesse computador por SSH.
  Se o Infinitary não estiver aberto lá, **Configurar a partir daqui** configura antes o seu imediato nele, como em [Configurar noutro computador](#set-it-up-on-another-computer).

O Infinitary pergunta uma vez se quer controlar o seu imediato a partir desse computador; prima **Controlar a partir daqui**.

Uma janela onde já tenha configurado alguma coisa mantém o seu próprio imediato. Para controlar antes o outro imediato a partir daqui, use **Colar o link** ou **Ligar-se pelo endereço**.
Se o Infinitary estava fechado quando esse computador adicionou este, abre o seu imediato na próxima vez que arrancar, seja o que for que lá esteja configurado.
Uma janela ao lado de um Infinitary que iniciou a partir do Terminal mantém o imediato desse Infinitary e não oferece nenhuma das duas formas; pare-o primeiro para as usar.
Um PC com Windows mostra só **Colar o link** e **Ligar-se pelo endereço**.
Veja [Os seus outros computadores](/pt-pt/your-other-computers/).

## O aviso de Diagnóstico {#the-diagnostics-notice}

Um aviso por baixo da caixa de mensagem diz o que o Diagnóstico envia e que nunca inclui o que escreve.
Aparece quer haja ou não uma subscrição ligada, e fica até lhe responder.
Escolha **OK** para o manter ativado, ou **Desativar**.
Pode mudar isto mais tarde nas [Definições](/pt-pt/settings/#general).
Veja [O que sai do seu computador](/pt-pt/what-leaves-your-computer/).

## O que o recebe depois de iniciar sessão {#what-greets-you-after-sign-in}

Assim que o seu imediato puder responder, o palco vazio pergunta **Em que vamos trabalhar primeiro?** por baixo do imediato, com **Diga-me na caixa de mensagem.** logo a seguir.

<img class="picture-dark" src="/pictures/first-launch-welcome-dark.webp" alt="O palco vazio depois de iniciar sessão: o imediato por cima de Em que vamos trabalhar primeiro?, Diga-me na caixa de mensagem., Ou comece por um destes:, quatro pontos de partida (Criar algo novo, Trabalhar numa pasta do meu computador, Clonar um projeto, Descobrir algo) e a linha mais discreta Trazer os meus projetos, para o kunchenguid/firstmate, por cima da caixa de mensagem." width="930" height="523" />
<img class="picture-light" src="/pictures/first-launch-welcome-light.webp" alt="O palco vazio depois de iniciar sessão: o imediato por cima de Em que vamos trabalhar primeiro?, Diga-me na caixa de mensagem., Ou comece por um destes:, quatro pontos de partida (Criar algo novo, Trabalhar numa pasta do meu computador, Clonar um projeto, Descobrir algo) e a linha mais discreta Trazer os meus projetos, para o kunchenguid/firstmate, por cima da caixa de mensagem." width="930" height="523" />

Por baixo de **Ou comece por um destes:** há quatro pontos de partida:

- **Criar algo novo** põe “Crie-me ” na caixa de mensagem.
- **Trabalhar numa pasta do meu computador** abre o seletor de pastas do seu computador e adiciona a pasta que escolher como projeto (inicia o git com um primeiro commit vazio, se ainda não for um projeto git). Depois põe “Em `<project>`, ” na caixa de mensagem.
- **Clonar um projeto** põe “Clone o projeto em ” na caixa de mensagem.
- **Descobrir algo** põe “Descubra ” na caixa de mensagem.

Complete a frase e envie-a.
Um ponto de partida, por si, não envia nada.
Num computador que controla um imediato noutro computador, ou no iPhone e iPad, **Trabalhar numa pasta do meu computador** põe antes “Trabalhe na pasta ” na caixa de mensagem, porque o seletor de pastas mostraria as pastas do computador errado.
Por baixo dos quatro pontos de partida há uma opção mais discreta para quem vem do `kunchenguid/firstmate`. **Trazer os meus projetos** abre o seletor de pastas do seu computador e prepara o pedido de migração na caixa de mensagem, com o caminho dessa pasta (ou só o texto, a partir de outro computador ou do seu telemóvel); veja [Mudar do kunchenguid/firstmate](/pt-pt/from-firstmate/).

A saudação desaparece assim que envia a sua primeira mensagem, por isso o primeiro cartão que vê é a resposta ao seu próprio pedido.

## O seu primeiro tripulante {#your-first-crewmate}

Na primeira vez que o seu imediato passa um pedido a um tripulante, aparece um cartão com o título **Um tripulante está a tratar disso**.

<img class="picture-dark" src="/pictures/first-launch-crewmate-dark.webp" alt="O cartão Um tripulante está a tratar disso: o imediato a enviar um tripulante, um painel Agora a dizer que um tripulante trabalha e que não é preciso acompanhar, um painel Mais tarde a dizer que um cartão volta aqui com uma resposta ou uma escolha, e Percebi." width="1163" height="654" />
<img class="picture-light" src="/pictures/first-launch-crewmate-light.webp" alt="O cartão Um tripulante está a tratar disso: o imediato a enviar um tripulante, um painel Agora a dizer que um tripulante trabalha e que não é preciso acompanhar, um painel Mais tarde a dizer que um cartão volta aqui com uma resposta ou uma escolha, e Percebi." width="1163" height="654" />

Diz que o tripulante trabalha em segundo plano, o que pode demorar um pouco, e que não é preciso acompanhá-lo.
Quando o tripulante tiver uma resposta, ou precisar que escolha, isso volta num cartão.
Só os cartões precisam da sua atenção.

Se o primeiro cartão desse tripulante chegar com este ainda aberto, este afasta-se para a resposta ocupar o palco, a menos que esteja a escrever uma resposta nele.
Aparece uma só vez.
Prima **Percebi**; o trabalho continua e, entretanto, pode pedir outra coisa.
Veja [A sua primeira tarefa](/pt-pt/your-first-task/).

## Adicionar o seu primeiro projeto {#add-your-first-project}

O seu imediato precisa de um projeto onde trabalhar.
A forma mais fácil é um ponto de partida no ecrã de saudação, ou as mesmas palavras na sua própria mensagem.

**Trabalhar numa pasta do meu computador** adiciona de imediato a pasta que escolher.
Nos outros pontos de partida, o seu imediato mostra um cartão que indica o projeto e como vai ser configurado.
Verifique as opções no cartão e depois prima **Adicionar projeto**, ou **Agora não** para o deixar.
Nada é adicionado até premir **Adicionar projeto**.

Também pode adicionar um projeto manualmente em Definições → Projetos, com **Adicionar projeto**.
Veja [Projetos](/pt-pt/projects/) para conhecer as opções disponíveis.

## Aberturas seguintes {#later-launches}

Quando uma subscrição pode responder, o Infinitary abre diretamente na caixa de mensagem.
Os seus cartões, tarefas e tripulação estão onde os deixou.

Depois de o Infinitary se atualizar, um cartão indica a nova versão e o que mudou.
Pode voltar a lê-lo mais tarde em [Definições → Geral](/pt-pt/settings/#general), em Versão.
Num Mac, **Novidades do Infinitary**, no menu Ajuda, também o abre.

Se a sua última subscrição deixar de funcionar, por exemplo porque terminou a sessão, o ecrã de boas-vindas volta até uma poder responder novamente.
Se o plafond do seu plano se esgotar, o seu imediato mostra antes um cartão a avisar disso e guarda as suas mensagens até poder responder.
Veja [Subscrições e plafond](/pt-pt/subscriptions-and-quota/).

Para abrir o Infinitary quando inicia sessão no computador, ative **Abrir ao iniciar sessão** em Definições → Geral.
