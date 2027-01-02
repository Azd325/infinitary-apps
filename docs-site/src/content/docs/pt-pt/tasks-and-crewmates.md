---
title: Tarefas e tripulantes
description: O que é uma tarefa, como passa do backlog a concluída, onde a acompanhar e como orientar o tripulante que a faz.
---

Uma tarefa é um trabalho que o seu imediato está a acompanhar, com uma chave como `WEB-12`.
Um tripulante é o ajudante de IA que faz o trabalho de uma tarefa, na sua própria cópia de trabalho do seu projeto.
Cada tarefa mantém um registo do que pediu, do que mudou e do que decidiu.
As provas e os outros ficheiros de trabalho de um tripulante ficam guardados uma semana depois de a tarefa fechar, ou mais, se assim o escolher nas [Definições](/pt-pt/settings/#general).

## Em que ponto está uma tarefa {#where-a-task-stands}

Tarefas, à direita da janela, lista as suas tarefas pelo ponto em que estão:

- **À sua espera**: um cartão da tarefa precisa da sua decisão.
- **Em curso**: um tripulante está a tratar dela agora.
  Uma tarefa que só outra pessoa pode fazer avançar, como os responsáveis de outro projeto, aparece no fim, em **à espera de outras pessoas**, e uma que adiou até dizer aparece em **adiadas por si**; nenhuma delas conta como em curso.
  Uma tarefa que adiou sai de **adiadas por si** assim que volta ao trabalho por iniciativa própria.
- **Na fila**: começa automaticamente quando estiver feito aquilo de que está à espera, como outra tarefa.
- **Backlog**: espera que a inicie.
  Prima **Iniciar** na linha dela quando quiser que comece.
  Uma tarefa atribuída ao seu imediato, como um passo que ele próprio dá depois de um merge, também espera aqui: o **Iniciar** dela entrega-a ao seu imediato em vez de a um tripulante. Quando o seu imediato a tem, passa para **Em curso**, diz *Com o seu imediato*, já não tem **Iniciar** e fica assim até o seu imediato a fechar.
- **Concluídas, 7 d**: terminadas esta semana.

Uma linha pode acrescentar uma palavra a seguir ao título, como “bloqueada”, “suspensa”, “verificações” ou “não arrancou”.
Uma tarefa que não arrancou oferece **Tentar novamente**.
A linha dela diz porquê.
Se nenhuma subscrição do computador em que é executada tinha plafond disponível, recomeça automaticamente quando uma delas o tiver.
Uma tarefa que pediu para manter à espera de outra volta ao seu imediato quando essa outra fecha, e ele pergunta-lhe o que fazer com ela.

Clique numa linha para abrir a tarefa.
Se um cartão dela estiver à sua espera, é esse cartão que aparece primeiro.

### Encontrar trabalhos anteriores {#find-earlier-work}

Prima **Procurar tarefas** no cabeçalho de Tarefas e escreva uma chave ou algumas palavras.
Os grupos reduzem-se às tarefas cuja chave ou título contém o que escreveu.
Em **anteriores**, também encontra trabalho concluído e abandonado por palavras em qualquer ponto do registo: o objetivo, um relatório, um cartão, as suas respostas, as suas mensagens e as respostas nos cartões.
Uma linha por baixo do título diz onde estavam as palavras, como “Num relatório”, com as palavras à volta.
Encontra palavras, não significados, por isso “login” não encontra “iniciar sessão”.
Ponha palavras entre aspas retas ("") para as encontrar lado a lado.
**Procurar tarefas** no seu telemóvel encontra o mesmo trabalho.

### A marca ao lado de cada tarefa {#the-mark-beside-each-task}

Cada linha de Tarefas começa com uma pequena marca.
A forma diz em que ponto está a tarefa, e a cor reforça-o.

- <svg class="task-mark" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.2"/></svg> **Backlog**: espera que prima **Iniciar**.
  Uma tarefa que um tripulante registou enquanto trabalhava noutra diz, quando para o ponteiro nela ou no mosaico dela no quadro, se o seu imediato já a viu e, depois de a ver, porque está à sua espera.
- <svg class="task-mark" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="8" cy="8" r="2" fill="currentColor"/></svg> **Na fila**: começa automaticamente quando puder.
- <svg class="task-mark" viewBox="0 0 16 16" aria-hidden="true"><circle class="task-mark-track" cx="8" cy="8" r="5" fill="none" stroke-width="1.5"/><path class="task-mark-ring" d="M8 3a5 5 0 1 1-5 5" fill="none" stroke-width="1.5"/></svg> **A iniciar**: o Infinitary está a preparar o tripulante dela.
- <svg class="task-mark task-mark-hot" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="currentColor" stroke="currentColor" stroke-width="1.2"/></svg> **Em curso**: um tripulante está a trabalhar nela agora.
- <svg class="task-mark task-mark-hot" viewBox="0 0 16 16" aria-hidden="true"><circle class="task-mark-ring" cx="8" cy="8" r="6" fill="none" stroke-width="1.2" stroke-dasharray="2.6 2.1"/><circle cx="8" cy="8" r="3" fill="currentColor"/></svg> **Em curso, com trabalho em segundo plano**: algo que o tripulante iniciou, como uma compilação ou uma execução de testes demorada, ainda está em execução.
- <svg class="task-mark task-mark-calm" viewBox="0 0 16 16" aria-hidden="true"><circle class="task-mark-ring" cx="8" cy="8" r="6" fill="none" stroke-width="1.2" stroke-dasharray="2.6 2.1"/><circle cx="8" cy="8" r="3" fill="currentColor"/></svg> **Em curso, à espera das verificações**: o tripulante espera que as verificações da alteração terminem.
  A linha acrescenta “verificações”.
- <svg class="task-mark task-mark-calm" viewBox="0 0 16 16" aria-hidden="true"><path d="M11.441 3.085 A6 6 0 0 1 11.441 12.915 M4.559 12.915 A6 6 0 0 1 4.559 3.085" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><circle cx="8" cy="8" r="3" fill="currentColor"/></svg> **Em curso, à espera do lote**: a alteração aprovada espera pelas verificações do lote em que entrou.
  A linha acrescenta “lote”.
- <svg class="task-mark task-mark-ok" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="currentColor" stroke="currentColor" stroke-width="1.2"/></svg> **Parada**: começou, mas o tripulante não está a trabalhar neste momento, e o trabalho fica guardado.
  Quando espera por outra tarefa, a linha acrescenta “a aguardar”.
- <svg class="task-mark task-mark-lava" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="currentColor" stroke="currentColor" stroke-width="1.2"/></svg> **Interrompida**: a resposta do tripulante parou antes de acabar.
  Diga-lhe o que fazer a seguir.
- <svg class="task-mark task-mark-calm" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="8" cy="8" r="3" fill="currentColor"/></svg> **À sua espera**: um cartão da tarefa precisa da sua decisão.
- <svg class="task-mark" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8 6 12 14 3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg> **Concluída**: está terminada.
- <svg class="task-mark task-mark-dim" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3 13 13 M13 3 3 13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg> **Abandonada**: foi abandonada.
  O trabalho abandonado aparece no quadro de tarefas, não em Tarefas.

Quando o computador em que uma tarefa é executada está fora de alcance, a marca mantém a forma e fica laranja, e a linha termina com “fora de alcance” ([Os seus outros computadores](/pt-pt/your-other-computers/#a-computer-that-runs-work)).
Por exemplo, uma tarefa do Backlog nesse computador mostra <svg class="task-mark task-mark-hot" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>.

Uma tarefa dividida em partes lista as partes por baixo dela.
Quando uma das partes começa, a tarefa aparece em Em curso, com as partes abertas por baixo.
Uma tarefa na fila mantém aí a marca Na fila. Uma tarefa do seu backlog cujas partes fazem o trabalho fica com a marca da parte aberta mais premente, como À sua espera enquanto o cartão de uma parte espera.
Isso inclui o trabalho aberto sob uma parte terminada, como as implementações de um plano que fechou como respondido.

Uma tarefa com partes mostra quantas tarefas abaixo dela estão concluídas, como 4/9, a todos os níveis: as partes dela, as partes dessas, e assim por diante.
Prima essa contagem para recolher a tarefa: por baixo do título fica então uma barra com um segmento para cada uma dessas tarefas. Primeiro as concluídas, depois as que estão em curso, a laranja, as que estão à sua espera, a azul, e as restantes em contorno.
Pare o ponteiro num segmento para ler o resumo dessa tarefa e clique nele para a abrir.

Enquanto uma tarefa está aberta ou em curso, uma prioridade urgente, alta ou baixa acrescenta uma marca ao lado da marca de estado: <svg class="task-mark task-mark-hot" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8.5 8 4.5 12 8.5 M4 12.5 8 8.5 12 12.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg> **Urgente**, <svg class="task-mark" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 10 8 6 12 10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg> **Alta**, <svg class="task-mark task-mark-dim" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6 8 10 12 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg> **Baixa**.
Uma tarefa com prioridade normal não mostra nenhuma.
O mosaico dela no quadro e os cartões mostram a mesma marca, o registo indica a prioridade, e parar o ponteiro na marca mostra a palavra.
Em cada grupo de Tarefas, as tarefas mais urgentes aparecem primeiro.
**Agrupar tarefas**, no cabeçalho de Tarefas, também pode listar as suas tarefas **Por prioridade**: um grupo para cada prioridade, com urgente e alta abertos, e normal e baixa recolhidos até os abrir.

Para ler por palavras o estado de uma tarefa e a razão dele, pare o ponteiro na linha dela ou vá até à linha com o teclado.

## O quadro de tarefas {#the-task-board}

Para uma vista mais completa, prima **Abrir o quadro de tarefas** no cabeçalho de Tarefas.
O quadro mostra À sua espera em cima e depois três colunas: Backlog, Na fila e Em curso.

<img class="picture-dark" src="/pictures/task-board-dark.webp" alt="O quadro de tarefas: uma linha com as etiquetas do projeto, uma tarefa à sua espera em cima e, depois, as colunas Backlog, Na fila e Em curso." width="876" height="493" />
<img class="picture-light" src="/pictures/task-board-light.webp" alt="O quadro de tarefas: uma linha com as etiquetas do projeto, uma tarefa à sua espera em cima e, depois, as colunas Backlog, Na fila e Em curso." width="876" height="493" />

As vistas do quadro também listam o backlog inteiro, **Concluídas, 7 d** e o trabalho abandonado esta semana.
**Os seus pedidos** lista cada uma das suas mensagens que iniciou trabalho no quadro, da mais recente para a mais antiga, com as tarefas que iniciou.
Uma tarefa com o merge feito diz se a sua app já a tem, e as tarefas concluídas recolhem-se numa linha que pode abrir.
Escreva palavras em **Procurar uma tarefa** para reduzir todas as colunas por chave ou título; **Resultados anteriores** lista trabalho concluído mais antigo que contém as palavras em qualquer ponto do registo.
Quando o seu projeto tem etiquetas, o quadro mostra uma linha com elas, e premir uma reduz o quadro às tarefas que a levam; consulte [Etiquetas](#tags).

Para mover uma tarefa, arraste o mosaico dela para outra coluna ou use o menu ⋯:

- Para **Na fila**: começa automaticamente quando puder.
- Para **Em curso**: começa agora.
- De volta a **Backlog**: volta a esperar pela sua palavra.
  Uma tarefa que já começou mantém o trabalho feito.
- Para a zona **Abandonar tarefa**: é abandonada.

Se mover uma tarefa for iniciar ou abandonar trabalho, o quadro pergunta uma vez antes.
O quadro nunca faz merge de nada: um merge só acontece no cartão de merge da tarefa.

Um tripulante pode parar a sua própria tarefa quando as instruções do projeto, uma verificação ou as suas palavras dizem para fazer uma pausa antes de a revisão continuar.
A tarefa volta ao backlog, e o estado dela diz quem a parou e porquê.
Nada volta à revisão até premir **Iniciar**, ou até o seu imediato a iniciar com base nas suas palavras ou quando estiver resolvido aquilo de que estava à espera.
A paragem também termina qualquer aprovação de merge dada antes dela, por isso nenhum merge é feito até voltar a clicar no botão de merge; um merge já enviado para o alojamento do seu projeto ainda pode ser concluído.
A **Atividade** diz quem a voltou a iniciar e com base em quê.

## O cartão da tarefa {#a-tasks-card}

Abra uma tarefa para ver o cartão.
Por baixo do título há uma barra de separadores:

- **Info**: o que pediu, em que ponto está, as etiquetas e como é entregue.
  Quando a tarefa se baseia noutra, como um plano que aprovou, **Baseia-se em** abre esse plano com as respostas que lhe deu.
- **Cronologia**: para onde foi o tempo da tarefa, desde que foi criada até fechar, ou até agora. Cada faixa - Em curso, Verificações, Revisão, À sua espera, À espera de outro trabalho, À espera de Iniciar, À espera na fila, A fazer merge e Nada registado - mostra os seus períodos num mesmo relógio e o seu total. As esperas antes de um início dizem porque é que a tarefa ainda não tinha começado: precisava primeiro de outro trabalho, ainda ninguém tinha pedido o início ou estava na fila à espera da sua vez. As faixas podem sobrepor-se, por isso os totais podem somar mais do que o todo. Passe de uma faixa para outra com as setas para cima e para baixo para ouvir o total de cada uma e ver os seus períodos. Quando uma tarefa fecha, a app guarda o tempo todo dela e o total de cada faixa. Assim, pode perguntar ao imediato para onde foi o tempo das tarefas de uma semana ou mostrá-lo num gráfico num painel seu.
- **Cartões**: os cartões que a tarefa lhe mostrou, com a quantidade.
- **Ficheiros**: todos os ficheiros, imagens, gravações e sons dos cartões da tarefa, cada um uma só vez, com a quantidade. Guarde ou abra os ficheiros, guarde-os todos de uma vez e abra as imagens e gravações no visualizador de imagens. Um ficheiro que seja um PDF, uma gravação, uma imagem ou um som tem **Ver**, que o abre no visualizador da própria app.
- **Atividade**: todas as linhas que a tarefa escreveu, por ordem.
- **Tripulante**: a conversa do próprio tripulante, linha a linha, enquanto trabalha.
- **Navegador**: uma página que o tripulante abriu no seu próprio navegador, quando tem uma.
  Consulte [O navegador da tripulação](/pt-pt/the-crews-browser/).

Um separador só aparece quando a tarefa tem alguma coisa para mostrar nele.

## Uma tarefa dividida em partes {#a-task-split-into-parts}

No separador **Info** de uma tarefa dividida em partes, a linha **Partes** conta as partes fechadas e lista todas as partes com o seu estado, pela ordem em que foram registadas.
Prima a contagem para recolher a lista e volte a premi-la para a abrir.
A partir de oito partes, as fechadas recolhem-se atrás de uma linha que pode abrir.
Para abrir o cartão de uma parte, clique na parte, ou vá até ela com o teclado e prima Enter; é aí que a inicia ou lhe responde.

Uma tarefa do seu backlog cujas partes fazem o trabalho nunca pede o seu próprio **Iniciar**.
Em vez disso, o topo do separador **Info** diz de que estão à espera as partes, como “A última parte aguarda que escolha Iniciar”, e a tarefa fecha automaticamente quando as partes fecharem.
Conta também o trabalho aberto sob uma parte terminada, como as implementações de um plano que fechou como respondido.

Quando aprova um plano de duas ou mais partes que não está sob nenhuma outra tarefa, as partes ficam registadas sob o próprio plano.
O plano mantém-se fechado como respondido, e fixá-lo mantém as partes abertas juntas por baixo dele, em **Fixadas**.

## Etiquetas {#tags}

Uma tarefa pode levar qualquer uma das etiquetas do seu projeto, como erro ou funcionalidade.
As etiquetas de um projeto criam-se em Definições → Projetos; consulte [Projetos](/pt-pt/projects/#tags).

Para etiquetar uma tarefa, abra o separador **Info** e prima **Editar etiquetas** na linha **Etiquetas**.
Um menu lista as etiquetas do projeto, e cada visto fica logo guardado.
A linha **Etiquetas** aparece assim que o projeto tem etiquetas.
Também pode pedir ao seu imediato que etiquete uma tarefa.

Pode encontrar tarefas por etiqueta em três sítios:

- **Procurar tarefas**, no cabeçalho de Tarefas, mostra uma linha com as etiquetas do projeto.
  Prima uma etiqueta para listar só as tarefas que a levam, **Sem etiqueta** para as que não levam nenhuma ou **Todas as etiquetas** para voltar a ver todas as tarefas.
- **Agrupar tarefas**, ao lado, lista as suas tarefas **Por etiqueta** em vez de **Por estado**.
  Cada etiqueta é um grupo, recolhido até o abrir.
  Em cada grupo, as tarefas mais urgentes aparecem primeiro; uma tarefa à sua espera continua na lista mesmo com o grupo recolhido.
- O quadro de tarefas tem a sua própria linha de etiquetas, e a vista **Por etiqueta** conta as tarefas de cada etiqueta pelo ponto em que estão.

As etiquetas aparecem para um projeto de cada vez: o projeto em foco ou o único dos seus projetos com etiquetas.
Para pôr um projeto em foco, consulte [Projetos](/pt-pt/projects/#focus-on-one-project).

## Orientar um tripulante {#steering-a-crewmate}

Pode dizer alguma coisa a um tripulante de três formas:

1. Escreva num dos cartões dele e prima **Chat**.
2. Escreva na caixa ao fundo do separador **Tripulante**.
   Também pode colar, largar ou adicionar aí imagens e ficheiros e enviá-los sem escrever nada.
   Um tripulante que está a trabalhar recebe as suas palavras enquanto trabalha; um que está parado recomeça a partir delas.
   Um tripulante que está a fazer uma revisão independente só as recebe quando a resposta em curso terminar; até lá, o separador **Atividade** mostra que esperam pela entrega.
3. Diga-o ao seu imediato, na caixa de mensagem.

Para parar a resposta de um tripulante, prima **Parar** no separador Tripulante.
A tarefa continua aberta, e pode dizer-lhe o que fazer a seguir.

## Rigor {#rigor}

O rigor é o grau de cuidado com que o trabalho é verificado antes de chegar até si.
Tem três níveis:

- **Rápido**: as verificações passam, e pouco mais.
- **Padrão**: o tripulante mostra a alteração a funcionar, com imagens, e executa os testes que importam.
- **Cuidadoso**: o Padrão e, depois, uma revisão independente e a prova de que a alteração funciona, antes do cartão de merge.

Cada projeto tem o seu próprio Rigor, em Definições → Projetos.
Para uma só tarefa, diga no pedido quanto rigor é preciso, por exemplo “tenha cuidado com esta”.
Num cartão de merge, **Rever com cuidado** sobe essa tarefa para Cuidadoso.

Uma [diretriz permanente](/pt-pt/knowledge/) pode definir o Rigor a partir do desenho de risco de um cartão de merge. Por exemplo: “uma alteração com Sensibilidade alta tem uma revisão cuidadosa” ou “uma alteração baixa em tudo pode ficar em Padrão”.
O tripulante compara as suas próprias avaliações com as suas diretrizes antes de publicar, e o seu imediato muda o Rigor dessa tarefa, e indica a diretriz.
Uma diretriz que baixa o Rigor nunca o baixa numa tarefa em que o tenha pedido expressamente ou em que outra diretriz o tenha definido.
Uma avaliação que o tripulante deixou de fora nunca conta como baixa e, sem uma diretriz dessas, o desenho não muda nada.

### Quando é feita uma nova revisão {#when-a-new-review-runs}

Em Cuidadoso, a revisão independente e a prova abrangem a versão que leram.
Um push posterior mantém ambas quando os ficheiros são os mesmos, como um push que só muda mensagens de commit, reordena commits ou os junta.
A linha **Revisão** da tarefa diz então “os mesmos ficheiros desta versão”.
As verificações que o seu projeto exige antes de um push, como repetir a execução dos testes, decorrem ao lado da revisão em vez de a suspender. O revisor aprova o código enquanto elas estão em execução, e a última revisão antes do push confirma que passaram nessa versão.
Um push que atualiza a tarefa com o ramo principal mantém a revisão do código quando a alteração em si continua igual, e o revisor avalia se a prova ainda é válida.
Um push que refaz a alteração sobre outras alterações aprovadas cujo merge é feito com ela mantém a revisão do código da mesma forma. Só contam as linhas da própria alteração, e ficam de fora os ficheiros que o projeto marca como gerados.
Antes de aprovar o merge, um push que muda o trabalho pode precisar de uma revisão da diferença e de novas provas para os cenários afetados.
Depois de aprovar o merge dessa alteração, o tripulante verifica as atualizações e as reparações posteriores sem uma nova leitura de rotina.
Uma reparação que muda o trabalho aprovado termina essa aprovação do merge; as verificações obrigatórias, as revisões pedidas e as regras de revisão do projeto continuam a aplicar-se.
Cada passo entre a revisão e o tripulante lê-se na **Atividade** da tarefa como uma linha, por exemplo “A ronda de revisão 2 em 7551832 encontrou 8 pontos a corrigir; a app enviou-os ao tripulante.”. As palavras enviadas ao tripulante ficam no separador **Tripulante**.
Uma linha de uma ronda de revisão também diz o tamanho da alteração nessa versão, por exemplo “A alteração em 7551832 soma +4621 −0 linhas.”. Os ficheiros que o projeto marca como gerados são contados à parte, para poder ver uma alteração crescer de uma ronda para a seguinte.
Quando uma alteração cresce muito para lá do plano aprovado ao longo das rondas de revisão, o revisor, ou o tripulante quando não há revisão aberta, deixa de acrescentar ao mesmo desenho e pergunta-lhe num só cartão. As opções são dar um passo mais pequeno que já funcione, manter todas as garantias com um desenho mais simples ou continuar tal como está. A sua resposta mantém-se até a alteração ultrapassar o que aceitou.

### Quando uma verificação real precisa do seu sim {#when-a-live-check-needs-your-yes}

Quando há verificações da prova que usam as suas contas, os seus planos ou os seus dispositivos, o tripulante pede-lhe o sim num só cartão, com uma linha para cada verificação: o que faz, o que usa e quanto custa uma execução.
Todas as linhas vêm marcadas, por isso um clique aprova-as a todas; desmarque as que recusar.
O seu sim abrange as execuções posteriores das verificações que deixou marcadas, e qualquer outra verificação é-lhe perguntada num novo cartão.
O cartão também indica uma verificação planeada que ainda precisa do seu sim e que não está nele.

### Quando não é possível fazer uma verificação real {#when-a-live-check-cannot-run}

Quando não é possível fazer uma verificação da prova, como uma que precisa de um segundo computador, o tripulante pergunta-lhe num só cartão quais podem avançar sem prova real; as restantes ficam suspensas.
O seu imediato pode fazer a mesma pergunta num cartão dele, e a sua resposta aí conta para essa tarefa.
O tripulante pode continuar a corrigir o trabalho enquanto o cartão espera: a sua resposta continua a contar desde que as verificações que o cartão indica digam o mesmo e nada mais recente as tenha executado.

### Que modelo faz a revisão {#which-model-reviews}

Uma revisão independente é feita por um modelo de outro fornecedor que não o de quem fez a alteração, no mesmo nível, para que uma segunda família de modelos a leia.
Quando nenhum outro fornecedor com sessão iniciada tem um modelo nesse nível, a revisão é feita no fornecedor de quem fez a alteração.

O seu plafond é a única exceção.
Quando os modelos de todos os outros fornecedores nesse nível têm 10% ou menos disponível, ou estão a gastar créditos, e o fornecedor de quem fez a alteração tem aí um modelo com mais de 10%, a revisão fica nesse fornecedor.
Um modelo de outro fornecedor cujo plafond ainda não foi lido faz a revisão na mesma.

**Why this model**, na tarefa, diz que modelo faz a revisão e indica o que foi preterido.

Para escolher o modelo, diga ao seu imediato:

- “Reveja as minhas alterações com” e o nome do modelo: o seu imediato guarda-o como diretriz permanente para as revisões seguintes, usada enquanto esse modelo puder fazer a revisão.
- “Mude” a chave de uma revisão “para” um modelo: o seu imediato muda só essa revisão em curso.

## Trocar o modelo de uma tarefa {#switch-a-tasks-model}

Uma tarefa que já começou pode trocar para outro modelo e continuar de onde está.
Mantém a chave, o ramo, a cópia de trabalho, o registo e o pull request; só muda o modelo que faz o trabalho.

No separador **Info** da tarefa, prima o valor de **Modelo**, ou execute **Trocar o modelo da tarefa** a partir da pesquisa de comandos.
O menu lista os quatro níveis de Dificuldade: A pedido, Difícil, Normal e Simples.
Cada nível abre uma lista ao lado:

- **Automático** indica o modelo que a app escolheria agora nesse nível; escolha-o para deixar a app escolher.
- Depois, cada modelo que colocou nesse nível em Definições → **Inteligência**. O que está a trabalhar agora diz **Em uso**.

Um modelo que não pode ficar com a tarefa agora continua na lista, esbatido, com o motivo: por exemplo, o plafond do plano esgotou-se ou não consegue ler as imagens do seu pedido.
Use as setas para se deslocar no menu, a seta para a direita para abrir um nível, a seta para a esquerda para voltar atrás e Esc para o fechar.

Também pode pedir ao seu imediato, por exemplo “Troque a WEB-12 para” e o nome de um modelo.

Um tripulante a meio de uma resposta acaba-a primeiro. A troca espera, e o registo da tarefa diz “A troca para” o novo modelo “faz-se quando esta resposta terminar”; até lá, continua a trabalhar o modelo atual.
O valor de **Modelo** mostra o modelo atual, uma seta e o novo, e **Dificuldade** mostra o novo nível da mesma forma quando muda.
Enquanto a troca espera:

- **Trocar agora** interrompe a resposta e troca de imediato, e o novo modelo continua o trabalho.
- **Manter**, seguido do nome do modelo atual, fica no modelo atual.

Cada passo tem uma linha na **Atividade** da tarefa.

Trocar não é o mesmo que pedir um resultado melhor.
Uma nova tentativa com um modelo mais forte inicia uma nova tarefa que continua o trabalho, com a sua própria chave; uma troca mantém a mesma tarefa.

## Mudar o raciocínio de uma tarefa {#change-a-tasks-reasoning}

Uma tarefa que já começou pode trabalhar noutro nível de raciocínio, como **Baixo** ou **Muito alto**, e continuar na mesma conversa e no mesmo modelo.
Peça ao seu imediato, por exemplo “Dê raciocínio alto à WEB-12”.

Um tripulante a meio de uma resposta acaba-a primeiro. O registo da tarefa diz “O raciocínio muda para” o novo nível “quando esta resposta terminar”, e até lá o tripulante trabalha no nível atual.
Enquanto a alteração espera:

- **Mudar agora** interrompe a resposta, e o tripulante continua o trabalho no novo nível.
- **Manter**, seguido do nível atual, fica nesse nível.

A alteração mantém-se se sair da app, e cada passo tem uma linha na **Atividade** da tarefa.

## Perguntar antes de fazer merge {#asking-before-merging}

Cada projeto ou pergunta antes de fazer merge ou faz merge por iniciativa própria.
Define-o o interruptor **Perguntar antes de fazer merge**, em Definições → Projetos.
Quando está ativado, o trabalho concluído espera pelo seu cartão de merge.
Quando está desativado, o merge do trabalho que passa nas verificações pode ser feito sem lhe perguntar, e depois recebe um cartão com a história dele.
Desative **Mostrar uma nota quando o merge é feito sem lhe perguntar**, logo por baixo, e esse cartão deixa de aparecer.
Para mudar isto numa só tarefa, diga-o ao seu imediato.

## Um passo que espera por trabalho {#a-step-that-waits-on-work}

Quando pede algo fora do seu projeto para depois de o trabalho estar feito, como fechar uma issue ou publicar uma novidade, o seu imediato regista esse passo como uma tarefa própria.
Essa tarefa espera por todas as que fazem o trabalho, incluindo as partes acrescentadas mais tarde.

- Só começa quando cada uma dessas tarefas tiver feito merge da sua alteração, ou terminado sem nada de que fazer merge.
- Se uma delas for abandonada, o passo não faz nada e o seu imediato avisa-o.
- Se pediu o passo para quando o trabalho estiver numa versão publicada, espera até que uma das tags do seu projeto contenha o trabalho; consulte [Automação](/pt-pt/automation/#when-it-runs).
  O próprio Infinitary lê as tags do seu projeto a cada 5 minutos, por isso o passo começa pouco depois de uma tag conter o trabalho; num projeto que nunca põe tags nas versões que publica, não há nada por que esperar.

O Infinitary não acrescenta a uma alteração palavras que fechem a issue no merge, por isso uma issue fecha através da tarefa própria desse passo.

## Fechar uma tarefa {#closing-a-task}

A maioria das tarefas fecha automaticamente:

- Fazer merge da alteração fecha a tarefa.
- **Descartar**, no cartão de merge, pede confirmação antes de terminar a tarefa sem merge.
  O seu trabalho fica guardado.
  Para recuperar trabalho guardado, abra o registo da tarefa e escolha **Iniciar novamente**. Uma nova tarefa continua a partir da versão guardada.
- **Concluído**, numa nota que responde à sua pergunta, fecha a tarefa como respondida.

Também pode fechar uma tarefa a partir do cartão dela:

- **Abandonar tarefa** termina-a.
  Um tripulante que esteja a trabalhar é interrompido, e o trabalho inacabado fica guardado.
- **Fechar como concluída**, numa tarefa que já começou, diz que o trabalho está feito.

Uma tarefa fechada mantém o seu registo.
O trabalho abandonado fica no quadro durante uma semana, só para leitura.
