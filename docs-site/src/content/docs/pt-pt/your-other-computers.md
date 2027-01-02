---
title: Os seus outros computadores
description: Adicione os seus outros computadores para controlar o seu imediato a partir de qualquer um deles, deixá-los executar o trabalho dos seus projetos e manter uma cópia que possa assumir.
---

Se a sua organização desativar o acesso remoto num computador gerido, só a janela e a linha de comandos desse computador chegam ao imediato e à tripulação que lá estão. Os dispositivos emparelhados continuam na lista e podem voltar a ligar-se quando a política deixar de se aplicar.
Num computador assim, a primeira abertura do Infinitary oferece apenas **Este computador**.

O seu imediato vive num só computador.
As tarefas, os cartões e a conversa dele ficam lá.
Pode controlar o seu imediato a partir de qualquer computador que adicione, e qualquer um deles pode executar o trabalho de um projeto.

Encontra tudo isto em Definições → **Dispositivos**, em **Os seus dispositivos**.
Abra as Definições com ⌘, (Ctrl+, no Linux e no Windows).

## O computador onde está o seu imediato {#the-computer-where-your-first-mate-lives}

Escolha um computador que fique ligado o máximo de tempo possível.
Os seus outros computadores e o seu telemóvel precisam que ele esteja acordado, com o Infinitary aberto.
A primeira abertura do Infinitary pergunta onde deve ficar o seu imediato: **Este computador**, **Outro computador** ou **Um que já está em execução** (veja [Primeira abertura](/pt-pt/first-launch/)).
Mais tarde, pode [mudar o seu imediato](#move-your-first-mate).

Enquanto esse computador estiver em suspensão ou fora de alcance:

- Outro computador mostra o que viu da última vez e diz “As alterações estão desativadas”.
  Uma mensagem que lá escreva não é enviada, e as suas palavras ficam na caixa de mensagem até esse computador voltar.
- As automações só são executadas enquanto o Infinitary estiver lá aberto e o computador estiver acordado.
  Uma execução perdida entretanto acontece uma vez, quando ele volta.

## O mapa dos seus dispositivos {#the-map-of-your-devices}

Em **Os seus dispositivos**, Definições → **Dispositivos** mostra os seus dispositivos num mapa.

<img class="picture-dark" src="/pictures/devices-map-dark.webp" alt="O mapa em Definições, Dispositivos: Este computador, marcado como Computador principal, ao centro, com build-box, MacBook Air, iPhone e iPad à volta. As linhas dizem Ligado, Fora de alcance e, a laranja, Sem Tailscale; a barra por cima diz 3 de 4 ligados e 2 de 5 no Tailscale, ao lado de Mapa e Lista, e uma legenda por baixo dá o nome de cada linha." width="1056" height="486" />
<img class="picture-light" src="/pictures/devices-map-light.webp" alt="O mapa em Definições, Dispositivos: Este computador, marcado como Computador principal, ao centro, com build-box, MacBook Air, iPhone e iPad à volta. As linhas dizem Ligado, Fora de alcance e, a laranja, Sem Tailscale; a barra por cima diz 3 de 4 ligados e 2 de 5 no Tailscale, ao lado de Mapa e Lista, e uma legenda por baixo dá o nome de cada linha." width="1056" height="486" />

O computador onde está o seu imediato fica ao centro, marcado como **Computador principal**, com os seus outros computadores e telemóveis à volta.
O mapa mostra até oito de cada vez; se houver mais, **Anterior** e **Seguinte**, por baixo dele, mudam de página.
Uma linha une cada dispositivo ao centro, e as palavras nela dizem em que estado está essa ligação:

- **Ligado**, numa linha contínua.
- **A ligar**, numa linha ponteada.
- **Fora de alcance**, numa linha interrompida.
- **A iniciar sessão**, enquanto esse dispositivo inicia sessão no Tailscale.
- **Sem Tailscale**, a laranja, quando essa ligação não pode usar o Tailscale (veja [Tailscale integrado](#built-in-tailscale)).

Um dispositivo pode dizer mais por baixo do nome, como **A atualizar** ou **A reiniciar**. Também pode dizer **Ligado · sem trabalho novo**, quando precisa de uma atualização antes de aceitar trabalho novo, ou **Janela ligada · trabalho ainda não pronto**, enquanto o Infinitary está lá aberto e o trabalho dele ainda não começou.
A barra por cima do mapa conta os seus dispositivos, como “3 de 4 ligados” e “2 de 5 no Tailscale”; a segunda contagem inclui o computador onde está o seu imediato.

Selecione um dispositivo para mostrar a linha dele por baixo do mapa, com os detalhes, os interruptores e o menu.
Quando abre Dispositivos, o computador onde está o seu imediato já está selecionado.
Sempre que esta página falar da linha de um computador, selecione primeiro esse computador.

**Lista**, ao lado de **Mapa** no canto superior direito, mostra todos os dispositivos de uma vez, cada um com o estado por extenso, e mantém o dispositivo que selecionou.
Uma janela demasiado estreita para o mapa mostra a lista em vez dele.
Com o teclado, Tab chega a **Mapa**, a **Lista** e aos dispositivos; num dispositivo, as setas passam para o seguinte ou o anterior, e Enter seleciona-o.

## Adicionar um computador {#add-a-computer}

1. No computador onde está o seu imediato, abra Definições → **Dispositivos**.
2. Prima **+ Um computador**.
3. Escreva o endereço do outro computador e prima **Adicionar**.

Comece por adicionar o computador pelo endereço: o computador onde está o seu imediato passa a mantê-lo atualizado e a chegar a ele sozinho, sem que tenha de lá voltar depois da configuração.
Escreva o endereço que usa com SSH para o outro computador, como `you@mini.local`.
O Acesso remoto tem de estar ativado lá; no Linux, o servidor SSH.
Os computadores da mesma rede aparecem em **Nesta rede**, para poder escolher um.
Também pode pedir ao seu imediato que adicione um computador, e ele recomenda o endereço.

Num Mac novo ou num computador Linux x64 ou ARM64 novo, a primeira abertura do Infinitary mostra o endereço a escrever: escolha **Um que já está em execução** e depois **Configurar a partir do computador do seu imediato**.
Mostra primeiro o endereço do computador que está a usar na rede privada, como o do Tailscale, e depois o endereço na rede local, cada um com **Copiar**.
Assim que o computador onde está o seu imediato o adicionar, essa janela abre automaticamente o seu imediato, desde que ainda nada tenha sido configurado nela.
Uma janela em que já iniciou sessão, adicionou um projeto ou falou com o imediato que lá está mantém o seu próprio imediato. O mesmo acontece com uma janela ao lado de um Infinitary que iniciou a partir do Terminal.
Se o Infinitary estava fechado nesse computador quando foi adicionado, abre o seu imediato da próxima vez que iniciar, seja o que for que lá tenha sido configurado.
Um PC com Windows liga-se antes com **Colar o link**, também em **Um que já está em execução**.

Por baixo do endereço, **Não consegue ativar lá o Acesso remoto?** oferece outras duas formas.
Cada uma adiciona um computador que pode fazer o que dizem os interruptores por cima delas (veja [Adicionar um computador que só aceita trabalho](#add-a-computer-that-only-takes-work)).

**Colar um link no Infinitary desse computador**, quando está junto desse computador ou quando se trata de um PC com Windows.
Copie o link e abra o Infinitary no outro computador pela primeira vez.
Quando o seu imediato perguntar onde deve ficar, escolha **Um que já está em execução**.
Depois, em **O seu imediato está noutro computador**, escolha **Colar o link**, cole-o e prima **Continuar**.
O Infinitary pergunta uma vez se quer controlar o seu imediato a partir dali; prima **Controlar a partir daqui**.

**Executar lá um comando**, quando pode escrever no Terminal desse computador, mas o Acesso remoto está desativado.
Copie o comando e execute-o uma vez no Terminal do outro computador, com o utilizador que deve executar o trabalho.
O comando obtém o Infinitary a partir do computador onde está o seu imediato, por isso os dois têm de estar na mesma rede.

Quando o seu imediato está num PC com Windows, **+ Um computador** oferece apenas o link e o comando.

Um link ou um comando funciona uma vez, durante dez minutos, e pode premir **Parar** antes disso.
Também pode fazer a ligação a partir do outro computador: na primeira abertura, escolha **Um que já está em execução** e depois **Ligar-se pelo endereço**, e escreva o endereço do computador onde está o seu imediato.

## Controlar o seu imediato a partir de outro computador {#control-your-first-mate-from-another-computer}

Depois de um computador se ligar, abrir lá o Infinitary mostra o seu imediato.
O topo da janela mostra o nome do computador do seu imediato depois de um ponto; pare o ponteiro sobre o ponto, ou chegue a ele com Tab, para ler “A controlar” e esse nome.
Os seus cartões, as suas tarefas e a sua conversa ficam no computador onde está o seu imediato.

Cada computador mantém as suas próprias definições de Aparência, Teclado e Painéis, além da tecla de ditado, do respetivo interruptor e do modelo de fala.
Os seus temas e estilos de música são a exceção: todos os computadores mostram os mesmos, guardados no computador onde está o seu imediato, e cada computador continua a escolher qual usa e qual toca.
Quando pede ao seu imediato, a partir de um computador, que mude uma dessas definições, ele lê-a e muda-a nesse computador, a menos que indique outro.
As outras secções das Definições são lidas e alteradas no computador onde está o seu imediato.
Um painel que muda definições, como **Lotes**, também funciona lá: as definições do seu imediato mudam no computador onde ele está, e o aspeto do computador que está a usar muda nesse computador.
Em Definições → **Geral**, pode mudar **Abrir ao iniciar sessão** ou reativar **Os seus painéis** depois de uma falha, mesmo sem nenhuma janela aberta nesse computador.

Para deixar de o controlar, abra Definições → **Dispositivos** nesse computador e prima **Sair**.
Para cortar o acesso de um computador ao computador onde está o seu imediato, abra o menu dele, os três pontos na sua linha, e escolha **Remover**.
Um computador que só controla o seu imediato precisa de um link novo para voltar.

## Controlar a partir de um navegador web {#control-from-a-web-browser}

Um navegador que emparelhe mostra a mesma janela que o Infinitary, com os seus cartões, as suas tarefas e a sua conversa.
Controla o seu imediato tal como outro computador.

1. No Infinitary, abra Definições → **Dispositivos**.
2. Em **Navegadores**, prima **Controlar a partir de um navegador web**.
3. Se lhe for pedido, prima **Iniciar sessão no Tailscale** e inicie sessão ou crie uma conta na página que se abre.
   O Tailscale dá ao computador onde está o seu imediato um endereço web que só os seus próprios dispositivos conseguem abrir.
4. Se lhe for pedido, prima **Abrir o Tailscale** e permita lá os endereços web seguros.
   Só o faz uma vez.
5. Quando o seu endereço aparecer, leia o código dele com o telemóvel, ou abra-o numa versão atual do Chrome, Edge, Firefox ou Safari em qualquer um dos seus dispositivos.

Onde a app do Tailscale já estiver em execução nesse computador, prima **Obter o meu endereço** em vez de iniciar sessão.
Um telemóvel ou computador que não consiga abrir o endereço também precisa da app do Tailscale, com sessão iniciada na mesma conta.

Para abrir o endereço num dispositivo sem o Tailscale, ative **Permitir que qualquer dispositivo abra o seu endereço web**, ao lado dele.
Enquanto estiver ativado, estranhos também podem chegar à página do seu imediato, mas só entra um navegador que ligue com um código de utilização única.
Da primeira vez, pode demorar até dez minutos a funcionar.
Desative-o no mesmo lugar ou, depois de fechar o painel, em **Navegadores**.
Se o endereço veio da app do Tailscale, um navegador que tenha ligado enquanto estava ativado precisa de um link novo depois de o desativar.

Para usar um navegador no computador onde está o seu imediato, prima **Abrir** no fundo do mesmo painel, nesse computador.
Para isso não é preciso o Tailscale.

Cada endereço funciona uma vez, durante dez minutos.
O navegador guarda uma chave que nunca sai dele, por isso não precisa de um endereço novo.
Qualquer pessoa pode encontrar o nome que está no seu endereço em listas públicas, mas esse nome não abre nada sem um link seu.

Num telemóvel, ou em qualquer janela de navegador com menos de 960 píxeis de largura, vê os ecrãs do Infinitary no iPhone: **Início**, **Tarefas**, **Atividade** e **Painéis**, com as Definições no topo.
Deslize um cartão para ver o seguinte.

Um navegador não tem ditado, tecla para mostrar cartões sobre outras apps nem atualizações próprias.

Um navegador pode avisar de novos cartões, e de respostas às suas mensagens, mesmo com a página fechada.
Nesse navegador, abra Definições → **Dispositivos**, prima **Ativar notificações** e autorize-as quando o navegador perguntar.
Num telemóvel, esse botão está em Definições → **Este telemóvel** → **Notificações**.
A linha de cada navegador diz se as notificações dele estão ativadas e quando foi mostrada a última.
Nada é enviado enquanto está num computador ou numa página que mostra o seu imediato.
Num iPhone ou iPad, adicione primeiro a página ao Ecrã principal a partir do menu **Partilhar** do Safari. Depois, emparelhe-a lá com um link novo de **Controlar a partir de um navegador web**.

Para cortar o acesso de um navegador, prima **Remover** na linha dele; qualquer separador que tenha aberto deixa logo de funcionar.

## Manter vários imediatos {#keep-several-first-mates}

Um computador pode manter vários imediatos, como o seu próprio e um noutro computador, e a janela mostra um de cada vez.
Para adicionar um, abra Definições → **Dispositivos** e, em **Adicionar outro imediato**, escolha **Colar o link** ou **Ligar-se pelo endereço**.
Os seus outros imediatos mantêm-se, e um imediato que esteja no computador que está a usar continua em execução.
Numa primeira abertura em que ainda nada foi configurado, a ligação substitui antes o imediato do computador que está a usar. A pergunta que aparece antes de se ligar diz qual dos dois casos é.
Um computador que tem o seu próprio imediato, ou que executa trabalho para um, só controla os imediatos que adiciona, e o trabalho destes não é executado ali.

Para dar a outro Mac ou computador Linux um imediato próprio, escolha **Noutro computador** ao lado de **Configurar um novo imediato**, no mesmo sítio, e escreva o endereço desse computador tal como inicia sessão nele por SSH.
O computador que está a usar faz a configuração e continua mesmo que feche as Definições ou mostre outro imediato; sair do Infinitary interrompe-a.
O menu no canto superior esquerdo mostra em que ponto está e quando precisa da sua resposta.
Quando o novo imediato estiver pronto, prima **Mostrar e iniciar sessão** para ligar uma subscrição para ele; até lá, a janela mantém o imediato que está a mostrar.
Uma conta que já executa trabalho para um imediato não pode ter um próprio: use lá outra conta.

O canto superior esquerdo da janela mostra o nome do imediato que está à vista.
Prima-o, ou ⌘I (Ctrl+I no Linux e no Windows), para abrir um menu. Lista cada imediato e se responde a partir daqui, para que possa trocar, seguidos de **Configurar um novo imediato**, de **Ligar-se a um imediato existente**, que abre **Ligar-se pelo endereço**, e de **Gerir imediatos**.
Onde a ligação substituiria o imediato do computador que está a usar, o canto superior esquerdo fica vazio.
Cada imediato que mantém e que não está à vista envia para aqui os seus cartões como notificações, cada uma com o nome do seu imediato; clique numa para mostrar esse imediato e o cartão.

A linha de cada imediato em Definições → **Dispositivos** oferece **Sair**, quer esteja à vista ou não.
Se sair do que está à vista, a janela mostra o que via antes dele.

## Mudar o nome de um computador {#rename-a-computer}

Cada computador que adiciona, o seu telemóvel e o computador onde está o seu imediato podem ter um nome escolhido por si.
Abra o menu na linha dele, os três pontos, e escolha **Mudar o nome**, ou peça ao seu imediato que lhe mude o nome.
Escreva o nome e prima Enter: passa a aparecer em todo o Infinitary, e o nome original continua a servir para escolher esse computador quando o pedir.
Deixe o nome vazio para voltar ao nome original.
Um nome que outro dos seus dispositivos já mostre é recusado.

## Escolher o que um computador pode fazer {#choose-what-a-computer-can-do}

Cada computador da sua lista tem interruptores em **O que pode fazer**, na linha dele em Definições → Dispositivos.
**Pode controlar o seu imediato**: o Infinitary aberto nesse computador mostra o seu imediato e os cartões dele.
Desative-o, e as janelas desse computador perdem logo o acesso; ele continua na sua lista e continua a executar trabalho.
**Pode aceitar trabalho**: podem começar lá tarefas novas.
Desative-o, e as tarefas que já lá estão terminam lá, nenhuma tarefa nova começa lá, e os projetos dele são executados no computador onde está o seu imediato.
Ao desativar um interruptor, a app pergunta primeiro. Se for o último que resta de **Pode controlar o seu imediato**, **Pode aceitar trabalho** e **Pode executar o seu imediato** (abaixo), pergunta antes se quer remover o computador.
Um interruptor que um computador não pode usar fica desativado e diz porquê: um telemóvel, por exemplo, só controla.

Em qualquer janela que controle o seu imediato, um computador que executa trabalho tem mais dois interruptores:

- **Pode executar o seu imediato**: mantém uma cópia sempre atualizada do seu imediato, para poder [assumir](#take-over).
- **Executa o seu imediato**: o seu imediato é executado lá.
  Só um computador o executa, e esse computador pode sempre controlá-lo e executá-lo.
  Ative-o noutro computador para [mudar o seu imediato](#move-your-first-mate) para lá.

Nenhum interruptor depende de outro.
No computador que executa o seu imediato, desativar **Executa o seu imediato**, **Pode executar o seu imediato** ou **Pode controlar o seu imediato** pergunta primeiro para que computador passa o seu imediato.

### O horário em que um computador aceita trabalho {#the-hours-a-computer-takes-work}

Em **Pode aceitar trabalho**, cada computador que executa trabalho, incluindo aquele onde está o seu imediato, diz quando aceita o trabalho que a app lhe envia por iniciativa própria: a qualquer hora, ou só no horário que lhe definiu.
**Alterar horário** abre-o ali mesmo: escolha os dias e uma hora em **De** e outra em **Até** para cada horário, e prima **Guardar horário**; um fim anterior ao início passa da meia-noite.
**A qualquer hora** limpa o horário.
Também pode dizer ao seu imediato, por palavras suas, quando um computador deve aceitar trabalho, e ele define o horário a partir delas.

Fora do horário, a app não envia nenhuma tarefa nova para esse computador: escolhe outro, ou a tarefa espera e diz quando começa o horário do primeiro.
O trabalho que lá está quando o horário termina passa para outro computador no fim da resposta em curso, ou fica em pausa até o horário recomeçar.
Uma tarefa que envia para um computador pelo nome, ou que inicia com **Começar agora**, segue a qualquer hora e continua a ser executada lá até terminar.

### Adicionar um computador que só aceita trabalho {#add-a-computer-that-only-takes-work}

**+ Um computador** mostra os mesmos dois interruptores em **O que pode fazer**, ambos ativados, por cima do endereço, do link e do comando.
Para adicionar um computador que só executa o trabalho dos seus projetos, desative ali **Pode controlar o seu imediato** e depois adicione-o pelo endereço, com um link ou com um comando.
Para adicionar um que só controla o seu imediato, desative antes **Pode aceitar trabalho**.
Não pode desativar os dois: ao desativar o que ainda está ativado, o outro ativa-se.

O computador entra apenas com o que escolheu.
O link diz isso onde o cola, e **Aceitar trabalho para ele** substitui **Controlar a partir daqui**; o comando di-lo no Terminal, e a Atividade di-lo quando o computador entra.
Um computador que já tem um imediato próprio só pode ligar-se para controlar o seu, por isso um link que só aceita trabalho não funciona lá.
Não é aqui que escolhe se o seu imediato se muda para esse computador: isso escolhe-se na linha dele, depois de se ter ligado.
Também pode pedir ao seu imediato um computador que só aceite trabalho; o cartão dele abre **+ Um computador** com esse interruptor já desativado.

## Um computador que executa trabalho {#a-computer-that-runs-work}

Qualquer computador que adicione pode executar o trabalho de um projeto, sem nenhuma janela lá aberta.
Inicia sessão nas suas próprias subscrições, e uma tarefa executada lá só usa essas.
Inicie a sessão desse computador numa subscrição em Definições → **Inteligência**, onde os inícios de sessão de cada computador estão num separador com o nome dele.
Depois, dê-lhe um projeto.

Em Definições → **Projetos**, abra um projeto e defina **Executa em**: **Automático**, **Este computador**, que é o computador onde está o seu imediato, ou um de **Os seus computadores**.
Também pode ser uma **Sandbox na nuvem** de um fornecedor que ligou (veja [Sandboxes na nuvem](/pt-pt/projects/#cloud-sandboxes)).
Enquanto esse computador estiver fora de alcance, as tarefas do projeto esperam, e nunca são executadas em vez disso no computador onde está o seu imediato.

Um projeto que só existe no computador onde está o seu imediato também pode ser executado nos seus outros computadores.
O Infinitary envia a esse computador o histórico do projeto, e o trabalho de cada tarefa volta para que se faça o merge na pasta do projeto.

Quando a app escolhe o computador para uma tarefa, as suas diretrizes permanentes podem dizer qual deles aceita trabalho, como “faça o trabalho de faturação no iMac” ou “não enquanto eu o estiver a usar”.
A app lê-as quando a tarefa começa, e a tarefa espera enquanto uma diretriz mantiver o trabalho novo fora de um computador.
Um computador com Linux não consegue saber se alguém o está a usar.
Uma tarefa que inicia com **Começar agora** começa mesmo assim.
Definições → **Dispositivos** cita a diretriz na linha de cada computador, e a **Atividade** da tarefa diz que diretriz seguiu.
O horário de um computador é uma definição própria, descrita acima; uma diretriz que indica horas não o define.
O trabalho já em curso fica onde está quando alguém começa a usar esse computador.
O horário do computador pode, ainda assim, mudá-lo ou pô-lo em pausa, e uma execução pesada que tenha esperado 30 minutos na fila também pode mudá-lo.
Uma tarefa que pôs ou manteve num computador fica lá, tal como uma cuja mudança cancelou depois de terminar o horário do computador.
Quando uma diretriz pede algo sobre os seus computadores que nada consegue cumprir, como quantas tarefas um deles aceita, o seu imediato diz-lho.

No computador onde está o seu imediato, também pode haver trabalho executado como outro utilizador.
Prima **+ A executar como outro utilizador** para criar o respetivo comando.

Remover um computador que executa trabalho traz primeiro de volta o trabalho sem merge que ele tem.

**Reiniciar o Infinitary**, na linha de um computador, volta a iniciar lá o Infinitary, como se o fechasse e abrisse, sem mudar lá nada.
O trabalho da tripulação é guardado primeiro, durante um minuto no máximo, e **Reiniciar mais tarde** desiste do reinício enquanto isso decorre.
Um computador que adicionou pelo endereço reinicia através do seu SSH, o que funciona mesmo quando o Infinitary está bloqueado lá.
O seu imediato também pode reiniciar um quando lho pedir.

O seu imediato sabe a quais dos seus computadores chega com a sua chave SSH: aos que adicionou pelo endereço.
Um computador em que o Infinitary teve de usar uma palavra-passe para lá pôr a sua própria chave não está entre eles.
Num deles, usa primeiro ações das Definições, como atualizar ou reiniciar.
Para um passo que nenhuma ação cobre, como ler lá um registo, inicia uma tarefa no computador onde está. Essa tarefa faz só esse passo através do seu SSH e deixa tudo o resto como está.

Um computador Linux ligado que executa o Infinitary a partir de um pacote pode atualizar-se sozinho, se conseguir executar uma cópia sem desativar a sandbox.
Dispositivos diz então que ele executa uma cópia própria do Infinitary.
O pacote e o comando `infinitary` ficam na versão instalada; remover o computador apaga a cópia e deixa o pacote.
Num computador que não consegue manter a sua própria cópia, atualizar o pacote do Ubuntu continua a exigir um clique e a palavra-passe da conta.

## Manter um computador acordado enquanto trabalha {#keep-a-computer-awake-while-it-works}

Enquanto a sua tripulação trabalha num computador, o Infinitary impede que ele entre em suspensão por inatividade, desde que esteja ligado à corrente.
Isto inclui um comando que a sua tripulação tenha deixado em execução em segundo plano, até terminar.
A usar a bateria, entra em suspensão como habitualmente.
O ecrã pode apagar-se na mesma, e fechar a tampa de um portátil continua a pô-lo em suspensão.
A linha de cada computador em Definições → **Dispositivos** diz o que ele faz, como **Fica acordado enquanto trabalha** ou **Entra em suspensão como habitualmente: a usar a bateria**, e cita a diretriz permanente que o decidiu, se houver.
Para mudar isto, diga ao seu imediato, por exemplo, “Deixe o meu MacBook entrar em suspensão depois das 22:00” ou “Mantenha o Mac mini acordado mesmo a usar a bateria”, e guarde-o como diretriz permanente.
Um computador Linux cujo ambiente de trabalho não oferece forma de impedir a suspensão, e que não tem `systemd-inhibit`, não pode ser mantido acordado, e a linha dele di-lo.

## Deixar as execuções pesadas esperar pela sua vez {#let-heavy-runs-wait-their-turn}

As execuções pesadas da sua tripulação, como instalações, compilações e conjuntos de testes, começam de imediato em todos os computadores, a menos que ative o **Agendador de recursos do sistema** desse computador.
Ative-o em Definições → **Dispositivos**, em **Enquanto trabalha** na linha desse computador. As execuções pesadas passam a esperar pela sua vez, para que o computador mantenha processadores e memória suficientes.
O registo da tarefa mostra então uma execução à espera da sua vez, que começa automaticamente assim que houver espaço.
Se o desativar enquanto há execuções à espera, a app pergunta primeiro e diz quantas começam de imediato.
As execuções já em curso continuam em qualquer dos casos.
Depois da atualização que o trouxe, um computador cuja tripulação tinha execuções pesadas à espera ou em curso manteve-o ativado; os outros começam com ele desativado.
Com ele ativado, a sua tripulação também inicia uma descarga de alguns gigabytes de forma a dar prioridade ao resto. Enquanto usa esse computador, ou no computador do seu imediato enquanto está em qualquer janela ou telemóvel, tudo o resto na ligação dele continua rápido; quando não há ninguém, a descarga usa a velocidade máxima. Os envios e algumas ferramentas, como as transferências de imagens do Docker, não dão prioridade.
Quando, mesmo assim, a descarga de uma tarefa ocupa toda a ligação desse computador durante um minuto inteiro enquanto o usa, a linha **Uso** do registo da tarefa di-lo, com a velocidade, e o tripulante dela é avisado uma vez, para poder reiniciar a descarga de forma a dar prioridade ao resto ou esperar até não haver ninguém. Isto também funciona com o agendador desativado; num computador com Windows, só é possível indicar uma descarga iniciada para dar prioridade ao resto.

Quando outro computador pode aceitar esse trabalho agora, o trabalho não fica horas à espera.
Depois de uma execução esperar 30 minutos, a app passa a tarefa para um computador que aceite trabalho, tenha mais de 30 minutos até ao fim do seu horário, não tenha nenhuma execução pesada à espera e tenha espaço para ela. Não o faz se escolheu ou manteve o computador da tarefa, ou se as suas diretrizes disserem outra coisa.
Esse computador já pode ter algo em execução, desde que o **Agendador de recursos do sistema** dele esteja ativado; com ele desativado, só um computador sem nenhuma execução pesada recebe a tarefa.
A tarefa muda no fim da resposta em curso, a execução mantém o lugar na fila, e a **Atividade** da tarefa diz quanto tempo esperou e para onde foi.

## Espaço em disco num computador que executa trabalho {#disk-space-on-a-computer-that-runs-work}

A Atividade avisa uma vez quando um disco se está a encher tão depressa que ficará sem espaço dentro de duas horas, ou quando tem menos de 20 GiB livres, mesmo com a tripulação parada.
O seu imediato contacta o tripulante cuja tarefa está a escrever o ficheiro, ou pergunta-lhe o que fazer quando a tripulação não consegue tratar disso.
Antes de lhe propor uma limpeza, também pede aos tripulantes cujas tarefas abertas ocupam mais espaço nesse disco que apaguem os ficheiros deles que possam voltar a criar; o Infinitary não apaga nada por iniciativa própria.
Um aviso não impede que comecem tarefas novas.
Enquanto o disco que guarda o trabalho de uma tarefa tiver menos de 10 GiB livres, um computador com o Agendador de recursos do sistema ativado faz uma execução pesada de cada vez nesse disco, como uma instalação, uma compilação ou uma verificação. Assim, um disco pequeno também conclui o trabalho; as execuções já em curso continuam.
O registo da tarefa mostra que uma execução à espera da sua vez está à espera de espaço em disco, com o espaço livre. Ela começa automaticamente assim que a execução anterior terminar ou o disco tiver mais espaço.
Se o espaço livre descer abaixo de 10 GiB num Mac, o Infinitary pode pôr em pausa um programa de uma tarefa cujo ficheiro não para de crescer e encheria o disco em 30 minutos.
A Atividade e o registo da tarefa dizem que programa ficou em pausa. As outras tarefas continuam, e um disco com pouco espaço, mas estável, não põe nada em pausa.
O tripulante pode terminar ou retomar o programa em pausa. O Infinitary nunca o retoma automaticamente.

## Mover uma tarefa para outro computador {#move-a-task-to-another-computer}

Uma tarefa já iniciada pode passar para outro computador que execute trabalho.
Abra o registo dela, prima **Mover para um computador** e escolha para onde vai.
A tarefa mantém a chave, o ramo, os ficheiros e o registo.
Muda assim que o tripulante terminar o que está a fazer; até lá, pode premir **Cancelar mudança**.
Na animação da tripulação agrupada por computador, o tripulante dela continua a trabalhar no seu lugar enquanto a mudança espera, com algumas das suas linhas a estenderem-se na direção do outro computador.
Quando o trabalho atravessa, o tripulante aparece desenhado metade em cada computador até chegar, e o resumo dele diz para onde está a mudar.

Quando o computador em que uma tarefa é executada está desligado ou fora de alcance, **Mover para um computador** continua a funcionar.
A tarefa continua então a partir do commit mais recente que o computador onde está o seu imediato trouxe de lá.
Antes de a mover, uma linha por baixo dos computadores indica esse commit e diz há quanto tempo foi trazido. Lista também o que fica no outro computador: os commits posteriores, as edições sem commit, os ficheiros que o git não acompanha e os ficheiros das pastas da tarefa.
Prima **Mover sem isso** para continuar com a mesma tarefa, os seus cartões e o seu ramo no computador que escolher, numa conversa nova que é avisada do que pode faltar.
Uma mudança que estava à espera do tripulante quando esse computador ficou fora de alcance oferece **Mover sem isso** ao lado de **Cancelar mudança**. O mesmo acontece com uma cujo computador continua ligado, mas não responde a nada há 15 minutos.
Quando o outro computador volta, deixa de trabalhar na tarefa e guarda o trabalho sem merge no computador onde está o seu imediato.

## Ficheiros noutro computador {#files-on-another-computer}

Um tripulante pode copiar um ficheiro de outro dos seus computadores para a tarefa dele, para o ler.
Só lê: nada é escrito noutro computador.
Um tripulante que é executado como outro utilizador no computador onde está o seu imediato só copia ficheiros desse computador, e pede ao seu imediato os que estão em qualquer outro.
Cada cópia acrescenta uma linha à Atividade da tarefa, com o nome do ficheiro e o computador de onde veio.

## Abrir um terminal {#open-a-terminal}

Pode abrir uma shell sua na janela do Infinitary, neste computador ou noutro dos seus que execute trabalho ou onde esteja o seu imediato.
Prima <kbd>⌃&#96;</kbd> (<kbd>Ctrl+&#96;</kbd> no Linux e no Windows) ou escolha **Abrir terminal** na pesquisa de comandos.
Da primeira vez, aparece a lista desses computadores, cada um com a sua pasta pessoal e os seus projetos: escolha um com as setas e prima Return.
Prima a tecla outra vez para arrumar os terminais, e mais uma vez para os trazer de volta.

- Cada terminal é um separador.
  **Novo terminal**, <kbd>⌃⇧&#96;</kbd> (<kbd>Ctrl+Shift+&#96;</kbd> no Linux e no Windows), acrescenta outro, até 8 em cada computador.
- É executado como o seu utilizador, na sua shell habitual, ou no PowerShell no Windows.
- Continua em execução quando o arruma ou fecha a janela, e todos os seus computadores o mostram.
  Um terminal aberto num computador que só controla termina quando sair do Infinitary nesse computador.
- Atualizar o Infinitary num computador termina os terminais que lá estão, e a atualização indica-os primeiro.
- Para mostrar algo ao seu imediato, selecione as linhas e escolha **Enviar a seleção ao imediato**.
  Juntam-se à sua mensagem, sem o que pareça ser uma palavra-passe ou uma chave.
  O seu imediato e a sua tripulação não veem mais nada num terminal, nem podem escrever nele.

Para impedir que os seus outros dispositivos usem o terminal de um computador, desative **Terminal a partir dos seus outros dispositivos** na linha dele em Definições → **Dispositivos**.

## Mudar o seu imediato {#move-your-first-mate}

Pode mudar o seu imediato, manter uma cópia ou escolher entre dois imediatos sem abrir uma janela no computador onde está o seu imediato.
Pode mudá-lo para o computador que está a usar, se este executar trabalho. A sua janela acompanha o seu imediato depois da mudança.
Ative **Executa o seu imediato** na linha de um computador que execute trabalho para mudar o seu imediato para lá.
Uma lista mostra primeiro tudo o que possa impedir a mudança, e só **Mudar agora** a inicia.
A lista também verifica se os seus outros dispositivos conseguiriam chegar lá ao seu imediato: esse computador fica um momento à escuta em cada endereço que lhes daria, e o computador onde está o seu imediato tenta ligar-se a eles.
Com o Tailscale integrado ativado lá, também fica à escuta no Tailscale, e o computador onde está o seu imediato tenta esse endereço através do seu próprio Tailscale integrado. Quando um endereço responde, a lista indica-o e diz se respondeu pelo Tailscale.
Quando nenhum responde, a lista indica cada endereço e o motivo, e **Mudar agora** fica desativado; se a firewall desse computador puder estar a bloquear os seus dispositivos, a lista mostra o comando que os deixa entrar.
Se souber outro endereço desse computador, como uma porta reencaminhada, escolha **Indicar outro endereço**, escreva-o e selecione **Verificar**.
Se o novo computador responder nesse endereço, os seus dispositivos tentam-no primeiro depois da mudança.
Num Mac em que o macOS não deixou o Infinitary usar a sua rede local, a lista di-lo e indica onde o permitir: Definições do Sistema › Privacidade e segurança › Rede local.
Os seus outros computadores, janelas e telemóveis que estejam ligados também o tentam, cada um através do seu próprio Tailscale integrado quando está ativado, e a lista indica os que lá chegaram. Um que não tenha conseguido aparece como aviso, com cada endereço que tentou. **Mudar agora** continua disponível, já que pode conseguir chegar ao seu imediato de outra forma depois da mudança.
A lista também oferece **Iniciar o imediato quando Mac mini iniciar sessão**, com o nome desse computador, e a opção fica ativada a menos que a desmarque.
Quando o seu imediato chega, a Atividade diz se ele inicia lá com a sessão; pode mudar isso mais tarde com **Abrir ao iniciar sessão** em Definições → **Geral**, em qualquer janela que controle o seu imediato.
Quando ele já estiver em execução lá, esse computador pode controlar e executar o seu imediato.
O computador que ele deixou continua a aceitar trabalho e mantém ativados **Pode controlar o seu imediato** e **Pode executar o seu imediato**, a menos que tenha desativado um deles para iniciar a mudança.
Mantém as subscrições e os outros inícios de sessão que o seu imediato lá tinha, por isso aceita trabalho sem lhe pedir que inicie sessão outra vez.
Para levar os seus [Segredos](/pt-pt/secrets/#when-your-first-mate-moves), confirme no computador que o seu imediato deixa ou no Mac ou PC com Windows que está a usar, se este aprovar usos de segredos. No novo computador, inicie sessão apenas nas subscrições que lhe faltam.
O que esse computador já executava por si passa a ser do seu imediato: as subscrições, os outros inícios de sessão e as tarefas. Assim, continua a ser um só computador na sua lista.
Se o seu imediato se mudou para lá numa versão anterior, faz o mesmo da primeira vez que inicia depois de uma atualização, e a Atividade di-lo uma vez. Se não conseguir, a linha desse computador em Definições → **Dispositivos** di-lo, o trabalho dele continua como antes, e o seu imediato volta a tentar depois da próxima atualização.
Quando a lista diz que falta a um computador o espaço em disco de que a mudança precisa, **Procurar espaço para libertar**, por baixo dessa linha, pede ao seu imediato que procure lá. O cartão dele lista o que pode sair, e nada é apagado sem que o escolha.

Quando o novo computador deixa de responder enquanto as suas tarefas já iniciadas estão a mudar, a mudança di-lo e volta a perguntar durante um minuto antes de desistir.
Enquanto a mudança termina lá, o Infinitary no novo computador só abre uma janela a dizer que o seu imediato se está a mudar para lá; volte a abri-lo dentro de alguns minutos.
Se a mudança não puder terminar, o novo computador desfaz o que a mudança alterou, e o seu imediato volta a iniciar onde estava.
Quando um programa nesse computador tem aberto um ficheiro de que isto precisa, os dois computadores indicam o ficheiro: feche esse programa, e o novo computador continua automaticamente.
Tudo o que o seu imediato lá tenha escrito antes disso é mantido, nunca apagado, e o computador que ele deixou indica a pasta.

Depois da mudança, o computador que o seu imediato deixou põe de lado os ficheiros antigos dele, sem apagar nada.
Quando outro programa desse computador tem um deles aberto, o Infinitary indica o ficheiro: feche esse programa e escolha **Tentar novamente**, ou reinicie esse computador.

## Manter uma cópia noutro computador {#keep-a-copy-on-another-computer}

Um computador que executa trabalho pode manter uma cópia sempre atualizada do registo do seu imediato.
Se o computador onde está o seu imediato se perder, ou ficar fora de alcance durante muito tempo, esse computador pode [assumir](#take-over).

1. Em qualquer janela que controle o seu imediato, abra Definições → **Dispositivos** e escolha o computador que vai manter a cópia.
2. Ative **Pode executar o seu imediato** na linha dele.

Faz uma cópia completa e depois recebe cada alteração que o seu imediato guarda.
Por baixo desse interruptor, a linha dele diz em que ponto está a cópia, como **Cópia sincronizada** ou **Cópia a atualizar-se 3 alterações** e, enquanto estiver fora de alcance, **Última cópia:** e uma hora.
Quando não foi possível ler um ficheiro do seu imediato, diz **Cópia incompleta** e indica o ficheiro: a cópia mantém a última versão que tinha, se a houver, e o seu imediato continua a tentar.
Pode manter uma cópia em mais de um computador.

A cópia guarda as tarefas, os cartões, a conversa, o conhecimento e as automações do seu imediato.
Esse computador nunca a abre até assumir.
Por si só, a cópia não guarda nenhum dos seus projetos, inícios de sessão ou Segredos:

- Quando assume, cada projeto é clonado outra vez a partir de onde está.
  Um projeto guardado apenas no computador que se perdeu começa lá vazio.
  Um projeto que não foi possível clonar também começa lá vazio, e é descarregado quando iniciar uma tarefa nele depois de o sítio onde está voltar a responder.
- **Pronto para assumir**, por baixo do interruptor, lista o que ainda faltaria a esse computador, como iniciar a sua própria sessão em cada subscrição que o seu imediato usa e onde os seus projetos estão.
  Um botão para cada um, como **Iniciar lá sessão em GitHub**, começa esse início de sessão a partir desta janela.
- **Manter lá os Segredos**, na mesma lista, mantém os seus Segredos com a cópia assim que o confirmar nesse próprio computador.
  Veja [Segredos](/pt-pt/secrets/#when-your-first-mate-moves).

Desativar **Pode executar o seu imediato**, ou premir **Deixar de manter uma cópia** nessa lista, põe-lhe fim, e esse computador apaga a sua cópia assim que estiver ao alcance.

Antes de um merge, de um push ou do uso de um segredo, o seu imediato espera até que cada cópia ao alcance tenha todas as alterações até ao momento.
Um computador que assuma sabe então o que já foi feito e não o repete.

## Assumir {#take-over}

Enquanto o computador que executa o seu imediato estiver fora de alcance, um computador que possa executá-lo pode assumir: o seu imediato começa lá a partir da cópia.
Nada assume por iniciativa própria, e nenhum temporizador decide: só o seu clique o faz.

Abra o Infinitary num computador que possa executar o seu imediato e abra Definições → **Dispositivos**.
Se esse computador não puder controlar o seu imediato, **Assumir** aparece antes no meio da janela.
Se a janela dele mostrar outro imediato, **Assumir** aparece na linha do imediato que não pode controlar, no menu no topo da janela e em Definições → **Dispositivos**.
Em **A controlar**, **Assumir** diz de quando é esta cópia e se o computador do seu imediato avisou que ia entrar em suspensão ou que o Infinitary foi encerrado lá.
Também lista cada uma das outras cópias, marcada com **pode ser mais recente** quando pode ter mais alterações.
Se houver uma cópia mais recente ao alcance, o computador que está a usar vai buscá-la primeiro.

1. Prima **Assumir**.
2. Prima **Assumir** novamente para confirmar, ou **Ficar** para deixar tudo como está.
3. Num Mac, confirme com o Touch ID ou a sua palavra-passe; num PC com Windows, com o Windows Hello ou a sua palavra-passe do Windows; no Linux, com a sua palavra-passe.

O seu imediato começa então no computador que está a usar, que passa a executá-lo.
Os seus outros computadores e o seu telemóvel encontram-no lá automaticamente, sem um link novo.
Um cartão pede lá cada início de sessão que lhe falta, e tem de adicionar os seus Segredos outra vez, a menos que ele os tenha mantido.
Se um ficheiro ou um projeto não chegou, a app indica-o assim que a passagem terminar.

O seu telemóvel também pode pedir a um computador que assuma.
Enquanto o computador onde está o seu imediato estiver fora de alcance, toque na linha por baixo da barra superior do telemóvel que o diz, ou abra as Definições do telemóvel e toque no nome desse computador.
Oferece **Assumir** para cada computador que pode executar o seu imediato e depois pede o Face ID ou o seu código.

### Se o computador perdido voltar {#if-the-lost-computer-comes-back}

Quando o computador que se perdeu volta, deixa de executar o seu imediato e passa a manter uma cópia.
Em **Passou o posto**, Definições → **Dispositivos** desse computador lista o que ele guardou depois da cópia, que nunca chegou ao seu imediato.
Pôs esse registo de lado, e nada o volta a abrir.
Para libertar o espaço que ocupa, remova-o em **Cópias antigas de uma mudança**, em Definições → **Geral**.

Se dois computadores disserem ambos que executam o seu imediato, Definições → **Dispositivos** pergunta em **Dois imediatos**: **Manter este**, ou manter o outro.
Noutra janela, ambos os botões indicam o nome do computador que manteria.
Merges, pushes e usos de um segredo esperam até escolher, e o que não mantiver deixa de executar o seu imediato e passa a manter uma cópia do outro.

## Como os computadores se encontram {#how-computers-find-each-other}

No computador onde está o seu imediato, Definições → **Dispositivos** mostra **Como os outros dispositivos encontram este computador**: **Nesta rede** e **Na sua rede privada**.
**Pela Internet** diz que o Infinitary só abre este computador à Internet enquanto **Permitir que qualquer dispositivo abra o seu endereço web** estiver ativado.
Está desativado até o ativar; enquanto estiver ativado, estranhos podem chegar a essa página, mas só entra um navegador que ligue com um código de utilização única.
Para controlar o seu imediato a partir de outro sítio, ponha os dois computadores na mesma rede privada.

### Alcançar o seu imediato noutro endereço {#reach-your-first-mate-at-another-address}

Um computador pode passar uma das suas portas a outro, como um PC com Windows a um sistema Linux que executa.
O seu imediato responde então num endereço que o próprio computador dele não conhece.
Num computador que o controle, enquanto ele estiver fora de alcance, abra Definições → **Dispositivos** e prima **Alcançar … noutro endereço** por baixo da linha dele.
Escreva o endereço, ou o endereço e a porta, e prima **Experimentar**.
O Infinitary só guarda o endereço se o seu imediato responder lá com a sua própria chave, e depois liga-se a esse endereço.
O seu imediato passa a oferecer esse endereço aos seus outros dispositivos, depois dos seus próprios, em **Endereços dados pelos seus dispositivos**, onde **Remover** o retira.

## Tailscale integrado {#built-in-tailscale}

Também pode ligar um computador com o Infinitary diretamente à sua rede Tailscale, sem lhe instalar a app separada do Tailscale. Abra **Definições → Dispositivos**, ative **Tailscale** e inicie sessão na página do Tailscale. A partir do computador onde está o seu imediato, ou de qualquer computador que o controle, também pode ativar o Tailscale integrado e iniciar ou terminar a sessão dele na linha de cada computador ligado, em **Definições → Dispositivos**.
Num computador que controla o seu imediato, o interruptor do computador que está a usar fica na linha dele em **Os seus dispositivos**, com o título **Tailscale neste computador**. Mantém-se ali enquanto o computador onde está o seu imediato estiver fora de alcance, e só nessa linha.

**Os seus dispositivos** mostra quais dos seus dispositivos estão no Tailscale. Cada linha entre dois dispositivos diz **Sem Tailscale**, a laranja, quando uma das pontas está fora do Tailscale, e a barra conta quantos dos seus dispositivos estão nele. Um computador fora do Tailscale diz na linha dele que, a partir de outra rede, não consegue chegar ao computador onde está o seu imediato. Um computador com a app separada do Tailscale conta como estando nele. Um iPhone ou iPad diz se está no Tailscale, através do Infinitary ou da app do Tailscale, e um que não esteja diz na linha dele para o ativar no Infinitary desse dispositivo, em **Definições → Dispositivos**. Um telemóvel com uma versão mais antiga do Infinitary nunca avisa sobre si próprio.

Enquanto o Tailscale integrado estiver ativado, o computador aparece na sua rede Tailscale como `infinitary-<computer>`, e os novos links de emparelhamento incluem o endereço Tailscale dele. Um computador que controla ou que executa trabalho, com o Tailscale integrado ativado, liga-se diretamente a ele através do seu próprio dispositivo Tailscale quando os endereços locais não respondem. A entrada continua a exigir o emparelhamento do Infinitary e as chaves fixadas de cada dispositivo; o nome no Tailscale só aparece como contexto.

O Tailscale vê apenas que o computador está online na sua rede Tailscale e retransmite pacotes WireGuard encriptados quando a ligação direta não é possível. Nunca vê as suas tarefas, mensagens, ficheiros ou chaves, e o envio de registos do Tailscale é excluído na compilação.

Veja também [iPhone e iPad](/pt-pt/iphone-and-ipad/) e [Resolução de problemas](/pt-pt/troubleshooting/).
