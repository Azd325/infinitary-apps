---
title: Projetos
description: Como adicionar um projeto ao Infinitary, reunir vários repositórios num só, dar-lhe etiquetas, focar a janela num deles, escolher como é feito o merge das alterações e removê-lo.
---

Um projeto é aquilo em que a sua tripulação trabalha: um repositório, ou vários que andam juntos, como uma app e o respetivo serviço.
Um repositório é uma pasta sua, mantida com git.
Cada tarefa pertence a um projeto, e cada chave de tarefa começa com a chave do respetivo projeto, como `WEB-12`.
Os seus projetos estão listados em **Definições → Projetos**, e premir a linha de um projeto abre a página dele.

## Adicionar um projeto {#add-a-project}

Pode adicionar um projeto de duas formas.

- **Peça ao seu imediato.**
  Diga em que projeto trabalhar, por exemplo “Clone o projeto em” seguido do link, ou peça que o trabalho comece num novo projeto.
  Quando o seu pedido refere trabalho a fazer, o cartão de configuração começa por esse trabalho, recolhe as definições sugeridas numa linha e arranca quando premir **Iniciar**.
  Quando ainda não há trabalho para iniciar, o cartão indica o projeto e as definições dele, e nada é adicionado até premir **Adicionar projeto**.
- **Adicione-o diretamente.**
  Abra **Definições → Projetos** e prima **Adicionar projeto** no fim da lista.

**Adicionar projeto** abre uma linha com quatro botões:

1. **Pasta neste computador** adiciona uma pasta que já tem no computador onde está o seu imediato.
   Num computador que controla o seu imediato, o botão indica o nome do computador do imediato, como **Pasta em Mac mini**, e pede o caminho da pasta nele.
   Se a pasta ainda não usar git, o Infinitary inicia o git nela com um primeiro commit vazio.
   Para cada outro computador que executa trabalho para o seu imediato, a linha também tem um botão como **Pasta em Studio Mac**. Escreva o caminho da pasta nesse computador, e o Infinitary copia-a para a sua pasta de projetos com todos os ramos, tags e alterações ainda sem commit.
   Os ficheiros que o git ignora, como `.env`, ficam para trás. A pasta nesse computador fica como está e não recebe nada do trabalho da sua tripulação. Numa janela nesse computador, **Pasta neste computador** faz a mesma cópia a partir do seletor de pastas dele.
   Numa pasta que não usa git, os ficheiros chegam como o primeiro commit da cópia, e só ficam para trás os que o `.gitignore` dela indica.
2. **Repositório do GitHub**, **Repositório do GitLab** ou **Repositório do Bitbucket** clona um projeto a partir de onde ele está.
   Escolha-o em **Os seus repositórios do GitHub**, use **Procurar um repositório** para o procurar ou cole o link.
   Com muitos repositórios, alguns podem não ter sido verificados, e a lista avisa disso; cole um link para adicionar um que falte.
3. **Novo projeto** cria um projeto vazio com o nome que escrever.
4. **Migrar uma configuração do kunchenguid/firstmate** abre o seletor de pastas no computador do seu imediato. Prepara depois na caixa de mensagem um pedido de migração com o caminho dessa pasta, sem o enviar (ou só o texto, a partir de outro computador); veja [Migrar do kunchenguid/firstmate](/pt-pt/from-firstmate/).

Um projeto clonado ou novo vai para a sua pasta de projetos.
A linha **Os novos projetos vão para** mostra essa pasta, e **Escolher pasta** muda-a.
Os projetos que já adicionou nunca saem do lugar quando a muda.

**Chave das tarefas** é opcional.
Escreva até quatro letras ou algarismos, e as tarefas do próximo projeto são numeradas com ela.
Deixe-a em branco, e o Infinitary cria uma chave a partir do nome do projeto.

Para um projeto noutro alojamento, peça ao seu imediato.

Se houver contas limitadas a projetos escolhidos, **Adicionar projeto** lista-as com as caixas desmarcadas. Marque só as contas que o novo projeto pode usar. As contas em **Todos os projetos** já o incluem.

## O seu início de sessão do GitHub, do GitLab ou do Bitbucket {#your-github-gitlab-or-bitbucket-sign-in}

Para clonar um projeto e propor as alterações dele, o Infinitary usa o seu início de sessão do GitHub, do GitLab ou do Bitbucket.

Se não tiver sessão iniciada quando premir **Repositório do GitHub**, **Repositório do GitLab** ou **Repositório do Bitbucket**, a linha mostra **Iniciar sessão no GitHub**, **Iniciar sessão no GitLab** ou **Iniciar sessão no Bitbucket** em vez dos seus projetos.
Esse botão abre **Definições → Integrações**, onde estão os seus inícios de sessão; veja [Integrações](/pt-pt/integrations/).
No GitHub, escreve um código na página do GitHub no seu navegador.
No GitLab, pode iniciar sessão no navegador ou colar uma chave, em gitlab.com ou no seu próprio servidor GitLab.
No Bitbucket, cria um token de API na sua conta Atlassian e cola-o, para projetos em bitbucket.org.
O formulário da chave indica os âmbitos a marcar na página da Atlassian.
Para o seu próprio servidor Bitbucket Data Center, versão 8.19 ou mais recente, escreva o endereço e cole um token de acesso HTTP com as permissões Project read e Repository write.
As alterações de um projeto do Data Center são propostas como pull requests, e o merge só é feito na versão que aprovou. Se entretanto alguém fizer push, não é feito nenhum merge e a tarefa avisa.
Um projeto do Data Center também pode escolher pull requests em lote. A sua tripulação pode ler e escrever no servidor, contribuir através do seu fork e retomar o trabalho com novos comentários no pull request ou com uma verificação falhada no ramo principal.
Um servidor Data Center não guarda logs de verificações, execuções nem ficheiros de versões: as verificações vêm de outro serviço, e cada uma tem um link para o lugar onde está o log.
Os seus projetos do Bitbucket são listados a partir dos espaços de trabalho a que pertence; com muitos, alguns podem não ter sido verificados, e a lista avisa disso.
As alterações de um projeto do Bitbucket são propostas como pull requests, como no GitHub e no GitLab; um projeto que adicionou antes disso passa a funcionar da mesma forma a partir da tarefa seguinte.
A descrição de um pull request do Bitbucket leva a história em texto, e as imagens ficam no cartão.
Um projeto do Bitbucket também pode escolher pull requests em lote, e os merges seguem as estratégias e a fila de merge que o ramo principal tem em bitbucket.org.
Num projeto do Bitbucket, a sua tripulação também pode ler os pipelines do projeto e o log de um passo, e pôr um ficheiro de uma versão em Downloads. Também retoma o trabalho com novos comentários no pull request, como no GitHub e no GitLab. O Bitbucket não permite descarregar os artefactos de um pipeline.
O seu início de sessão fica no computador onde está o seu imediato.

Se um início de sessão deixar de funcionar, um cartão pede-lhe que inicie sessão novamente.
O trabalho que precisa dele espera até o fazer.

### Uma organização que bloqueia o Infinitary {#an-organization-that-blocks-infinitary}

Uma organização do GitHub pode limitar as apps que abrem os projetos privados dela, e o GitHub oculta-os ao Infinitary até a organização o aprovar.
Quando o GitHub indica a organização, **Adicionar projeto** e o seu imediato também a indicam, e uma tarefa que não pode começar espera num cartão que diz qual é.
Há duas formas de avançar:

- Um dos proprietários da organização aprova o Infinitary na página do GitHub para isso, que o cartão abre com um link.
  Um membro pode pedir essa aprovação na mesma página.
- Em alternativa, escolha **Usar o GitHub CLI** em **Definições → Integrações**, no computador onde a tarefa é executada.
  O Infinitary só pede ao GitHub CLI o início de sessão dele depois dessa sua escolha.

Se o que a organização pede é o início de sessão único dela, o cartão tem um link para essa página no GitHub.
A tarefa começa automaticamente assim que o GitHub abrir o projeto.

### Várias contas no mesmo alojamento {#several-accounts-on-one-host}

Pode iniciar sessão no GitHub, no GitLab, no GitHub Enterprise ou no Bitbucket com mais de uma conta. Cada projeto usa exatamente uma delas para tudo: clonar, fazer push, os pull requests e o nome que os commits levam.
Com duas ou mais contas num alojamento, **Adicionar projeto** tem uma opção **Conta** que lista os projetos dessa conta, e a página de um projeto em **Definições → Projetos** tem uma definição **Conta**.
Um link colado, uma pasta adicionada ou um endereço alterado usa a conta que o consegue abrir ou, entre essas, a que pode fazer push. Quando ainda sobra mais de uma, escolha uma em **Conta** e adicione novamente.
Os projetos que adicionou antes da segunda conta mantêm a conta que usavam.
Se a sessão da conta de um projeto for terminada ou a conta perder o acesso, as tarefas dele esperam num cartão que indica a conta e o computador, e nunca usam outra conta.

Em **Definições → Integrações**, prima **Alterar** em **Faz commits como**, por baixo de um início de sessão no grupo de um computador, para definir o nome e o e-mail dos novos commits de tarefas nesse computador.
Escolha **Usar as definições do Git** para manter a predefinição.
Quando nenhum dos dois indica um nome, os novos commits levam o endereço privado de commits que o GitHub ou o GitLab dá à sua conta, que os associa a ela sem mostrar o seu e-mail. **Faz commits como** mostra esse endereço.
Num GitHub Enterprise Server, esse endereço pode não ficar associado à sua conta.
Isto não altera o seu início de sessão nem os commits anteriores.

## Vários repositórios num projeto {#several-repositories-in-one-project}

Um projeto começa com um repositório e pode ter mais.
A página dele tem um separador para cada um e depois **Projeto inteiro** para o que partilham.

Pode adicionar um repositório a um projeto de duas formas.

- **Peça ao seu imediato.**
  Diga a que projeto se junta o repositório.
  O seu imediato traz-lhe um cartão, e nada é adicionado até premir **Adicionar repositório** nele.
- **Adicione-o diretamente.**
  Prima **Adicionar um repositório**, depois do último separador, e escolha uma pasta, um repositório para clonar ou **Novo repositório**, tal como faz para um projeto.

As tarefas do repositório usam a chave das tarefas do projeto.
Cada tarefa trabalha num só repositório, e o separador **Info** da tarefa indica-o ao lado do projeto.
Cada repositório mantém as suas próprias definições, como **Para onde vão as alterações**, **Perguntar antes de fazer merge** e **Rigor**: escolha o separador dele para as mudar.
Um projeto com vários repositórios tem um nome próprio, que se muda em **Nome**, na caixa **Projeto**.

## Mover um repositório para outro projeto {#move-a-repository-to-another-project}

Um repositório pode mudar para outro projeto ou para um projeto só dele.

- **Peça ao seu imediato.**
  Quando indica a mudança exata, ela é feita de imediato.
  Quando é o seu imediato a sugeri-la, um cartão mostra para onde vai cada repositório e que tarefas o acompanham, e nada muda de lugar até premir **Aplicar mudança**.
- **Mova-o diretamente.**
  No separador do repositório, escolha um projeto na linha que oferece a mudança, prima **Mover** e prima **Mover** novamente para confirmar.

O repositório mantém o nome, a pasta e as definições.
As tarefas dele vão junto, e cada uma mantém a sua chave.
Um projeto que fica sem repositórios sai da lista: as restantes tarefas, as etiquetas e as automações passam para o outro projeto, e a chave dele nunca mais é usada.
Para juntar dois projetos, mova os repositórios de um para o outro.

## Mover a pasta de um projeto {#move-a-projects-folder}

Um projeto pode acompanhar a sua pasta até um novo lugar no computador onde está o seu imediato.

1. Primeiro, mova a pasta ou mude-lhe o nome.
   Mudá-la nas Definições nunca move ficheiros.
2. Abra o projeto em **Definições → Projetos** e escreva o novo lugar em **Pasta**.
3. Prima **Guardar detalhes**.

As tarefas abertas vão junto, com os commits e as edições ainda sem commit, e um tripulante a meio do trabalho continua.
Indique a pasta que mudou de lugar, não outra cópia do projeto. Se a pasta não tiver o trabalho de uma tarefa já começada, o Infinitary indica essa tarefa e não muda nada.

## Etiquetas {#tags}

Cada projeto tem a sua própria lista de etiquetas, como erro, funcionalidade ou ideia.
Uma etiqueta tem um nome e uma descrição que diz que tarefas se enquadram nela.
As etiquetas ajudam a encontrar e a agrupar tarefas, e nada mais no Infinitary depende delas.

A página de um projeto lista as etiquetas dele em **Etiquetas**, cada uma com o número de tarefas que a levam.

- **Sugerir etiquetas**, visível enquanto um projeto não tem etiquetas, faz um pedido ao seu imediato. Ele lê as tarefas do projeto e responde com um cartão de etiquetas sugeridas, que pode mudar numa resposta.
- **Adicionar uma etiqueta** pede o nome da etiqueta e que tarefas se enquadram nela.
- **Editar** muda o nome ou a descrição de uma etiqueta.
  Uma etiqueta com o nome mudado continua nas tarefas que a levam.
- **Remover** tira a etiqueta de todas as tarefas que a levam, depois de uma pergunta que diz quantas são.

Também pode pedir ao seu imediato que adicione, mude ou remova as etiquetas de um projeto.
Uma tarefa que muda para outro projeto perde as etiquetas, a não ser que todo o seu projeto se tenha juntado a esse.
Para etiquetar uma tarefa e para encontrar tarefas por etiqueta, veja [Tarefas e tripulantes](/pt-pt/tasks-and-crewmates/#tags).

## Cópias de trabalho {#working-copies}

A sua tripulação nunca trabalha diretamente na pasta do seu projeto.
Cada tripulante trabalha na sua própria cópia de trabalho do projeto, no seu próprio ramo.
Os seus ficheiros ficam como estão até fazer merge de uma alteração.

Na página do projeto em **Definições → Projetos**, **Executa dentro de** escolhe onde a sua tripulação executa os comandos: **Cópia de trabalho**, que é a predefinição, ou um contentor local com **Docker**, **Podman** ou **Apple container**.
Num contentor, os comandos alcançam a rede e a cópia e as pastas da própria tarefa, não os outros ficheiros do seu computador.
Instale a app de contentores e mantenha-a aberta em cada computador que executa as tarefas do projeto; caso contrário, essas tarefas não começam.
O Antigravity executa os comandos no próprio computador, por isso não aceita tarefas num projeto destes.
Num Mac com processador Apple, a lista também oferece uma máquina virtual com Linux ou com macOS no **Tart**, cuja instalação fica a seu cargo. A de macOS já traz o Xcode.
A primeira máquina virtual de um computador descarrega o respetivo sistema, muitas vezes com dezenas de gigabytes, e o macOS permite no máximo duas máquinas virtuais com macOS ao mesmo tempo em cada Mac.
Num PC com Windows, o **WSL** e o **Hyper-V** dão antes a cada tarefa um Linux próprio, com a cópia da tarefa lá dentro.
Se o Windows ainda não tiver um deles ativado, ou ainda não deixar a sua conta usar o Hyper-V, a tarefa não começa e indica o comando a executar no PowerShell.
O Claude também não aceita tarefas aí, porque as ferramentas dele trabalham nos ficheiros do computador.
Uma tarefa que já começou fica onde está quando muda esta definição.

### Sandboxes na nuvem {#cloud-sandboxes}

Uma sandbox na nuvem executa os comandos da sua tripulação nos computadores de um fornecedor, através da conta que lá tem.
Ligue a E2B, a boat.dev ou a Agent37 uma só vez em **Definições → Integrações**, e qualquer dos seus projetos a pode usar (veja [como ligar uma](/pt-pt/integrations/#cloud-sandboxes)).

Para enviar para lá todas as tarefas novas de um projeto, escolha **Sandbox na nuvem** em **Executa em**, na página do projeto em **Definições → Projetos**.
Para enviar uma só tarefa, diga-o ao seu imediato antes de ela começar, como “execute a correção da documentação numa sandbox na nuvem”.
Quando aprova um plano, o menu ao lado do botão também a oferece, em **Computador**.

Para enviar para lá um tipo de trabalho, dê ao seu imediato uma diretriz permanente, como “o trabalho de documentação é executado numa sandbox na nuvem”.
Onde **Executa em** de um projeto está em **Automático**, uma tarefa dessas começa então numa sandbox quando o modelo que lê as suas diretrizes conclui que uma sandbox a consegue fazer e, caso contrário, num computador.
Um computador ocupado, só por si, nunca envia uma tarefa para lá.

Quando escolhe **Sandbox na nuvem** para um projeto, o Infinitary indica os fornecedores para onde iria o código dele, que cobram na sua conta enquanto uma sandbox está em execução.
Não envia nada para lá antes de premir **Permitir**, e um fornecedor que ligar mais tarde pede a sua própria permissão.
Quando é uma só tarefa a primeira a ir, quem pergunta é um cartão.
Diz qual é o limite mensal e quantas tarefas, aproximadamente, ele abrange.
**Permitir** também abrange as tarefas seguintes do projeto, e **Executar num computador** inicia a tarefa num computador.
Uma tarefa nova vai para o primeiro desses fornecedores, pela sua ordem, cuja chave funcione e cujo limite mensal ainda tenha margem.
Uma tarefa que nenhum fornecedor pode receber espera, por exemplo enquanto o limite mensal estiver atingido ou o fornecedor estiver em pausa, e nunca é executada num computador em vez disso.
Isto aplica-se a uma tarefa que tenha sido enviada para lá por si ou pelo projeto dela.
Uma que uma diretriz permanente envie para lá começa antes num computador, também enquanto o projeto dela ainda precisar do seu **Permitir**.
O cartão que o pede cita a diretriz, e **Executar num computador** também faz com que deixe de perguntar sobre esse projeto até outra diretriz enviar trabalho para lá.
Os detalhes da tarefa dizem porque espera e, mais tarde, que fornecedor a executa e quanto custou até ao momento.
Na animação da tripulação, agrupada por computador, os tripulantes de cada fornecedor orbitam juntos sob o nome dele, e o resumo de um tripulante diz quando a sandbox dele está parada.
Uma tarefa que já começou fica no seu fornecedor até a tirar de lá.
Para isso, prima **Mover para um computador** no registo dela, ou diga-o ao seu imediato.
Os ficheiros e commits dela vêm para o computador onde o seu imediato está, a sandbox é eliminada assim que chegarem, e a mesma conversa continua aí.
Quando um tripulante diz que falta na sandbox algo de que o trabalho precisa, como o Xcode, um cartão pergunta se quer mover a tarefa.
Uma tarefa que uma diretriz permanente tenha enviado para lá muda-se automaticamente.

A chave de API fica em [Segredos](/pt-pt/secrets/), no computador onde o seu imediato está, por isso é esse computador que executa estas tarefas.
Pode ser um Mac, um computador Linux ou um computador com Windows.
Os modelos do Antigravity não podem trabalhar lá e, a partir de um computador com Windows, os do Claude também ainda não.

## Focar um projeto {#focus-on-one-project}

Com dois ou mais projetos, a barra superior mostra um botão com o projeto.
Prima-o, ou prima ⇧⌘P (Ctrl+Shift+P no Linux e no Windows), para abrir uma linha com os seus projetos.
Cada botão conta as tarefas à sua espera, a tripulação que está a trabalhar e as tarefas paradas em “Em curso”, como uma que aguarda as suas verificações.
Escolha um projeto para focar a janela nele.

Enquanto um projeto está em foco:

- O painel Tarefas e o quadro de tarefas mostram só as tarefas desse projeto.
- A Atividade mostra só as linhas sobre esse projeto e as que não são de nenhuma tarefa.
- Os cartões sobre outros projetos esperam até o foco mudar.
  Nada é fechado, e todos os projetos continuam a enviar notificações.
- As linhas por cima da caixa de mensagem e [a conversa inteira](/pt-pt/the-first-mate/#the-whole-conversation) mostram só as mensagens e os cartões desse projeto e os que não são de nenhum projeto.
- Uma linha curta ao lado do botão diz quantas tarefas estão à sua espera noutros projetos, como “2 à espera noutros projetos”.
- O seu imediato fica a saber do foco com cada mensagem que envia.
  A não ser que indique outro projeto, ele põe o trabalho novo nesse projeto. As respostas dele e as ações sobre muitas tarefas abrangem só esse projeto e dizem o que deixaram de fora.

Para ver onde é executado o trabalho de um projeto sem o focar, aponte para um tripulante no meio da janela, ou toque nele no telemóvel.
Enquanto o resumo dele está aberto, todos os tripulantes de outros projetos ficam com um quarto da luz, em todos os computadores, e ninguém se move.
Feche o resumo e a luz volta.

Cada chave de tarefa tem uma parte do projeto, como `WEB` em `WEB-12`. É assim no cabeçalho, no texto, no título e na conversa de um cartão, na página de uma tarefa, no painel Atividade e nas Definições. Aponte para essa parte para ver as contagens e os repositórios do projeto.

Prima o **×** ao lado do botão (**Mostrar todos os projetos**), ou escolha **Todos os projetos** na linha, para voltar a ver tudo.
O Infinitary lembra-se do seu foco quando o reinicia.

No seu iPhone ou iPad, toque em **Filtro** à direita da barra superior para focar o telemóvel num projeto.
O telemóvel guarda um foco próprio para cada computador, separado do foco no seu computador.
Enquanto estiver ativo, uma linha por baixo da barra superior indica o projeto; toque no **×** dela para voltar a ver todos os projetos.
Tal como no computador, os cartões sobre outros projetos esperam fora do **Início** até escolher o projeto deles ou **Todos os projetos**; toque na notificação de um cartão para o ver mesmo assim.

## Como as alterações chegam ao seu projeto {#how-changes-reach-your-project}

Abra um projeto em **Definições → Projetos** para escolher como é feito o merge do trabalho terminado.

**Ramo de trabalho** indica o ramo a partir do qual o trabalho novo começa, com o qual é atualizado e para o qual é proposto.
A pasta do projeto é atualizada nesse ramo depois de um merge.
Um computador emparelhado recebe um pedido de atualização antes de o trabalho novo desse projeto começar nele.
Deixe-o vazio para usar o ramo predefinido do projeto.
Um nome que não seja um ramo onde o projeto está é recusado, e o trabalho não começa a partir de outro ramo.
Um pull request que aponte para outro ramo continua apontado para lá.
Quando indica um ramo para um só trabalho, essa tarefa começa a partir dele e a alteração vai para ele.
Um plano que aprove pode indicar um para cada parte: o cartão do plano mostra-o por baixo dessa parte, e aprovar o plano cria um ramo que o plano diga ser novo.
Essa alteração abre o seu próprio pull request, e o merge é feito à parte quando a aprova, mesmo que o projeto faça merge em lotes.
Os detalhes da tarefa indicam esse ramo, e todos os cartões de merge indicam o ramo para onde vai a alteração.
**Para onde vão as alterações** oferece:

- **Pull requests**: cada alteração é proposta como um pull request no GitHub, no GitLab ou no Bitbucket.
- **Pull requests em lote**: as alterações que aprovou são combinadas num só pull request em lote, com um commit para cada alteração, e o merge é feito quando as verificações passarem.
  No GitHub, um pull request aberto que a sua tripulação reviu junta-se ao lote quando o aprova, com os commits dele inalterados, onde as regras do projeto permitam commits de merge.
- **Merge local**: o merge da alteração é feito no projeto, no computador onde está o seu imediato, sem pull request.

Um projeto que está só no computador do seu imediato oferece apenas **Merge local**.

Quando uma alteração está pronta, o tripulante dela traz-lhe um cartão de merge.
O botão do cartão diz o que faz, como **Fazer merge do pull request**, **Fazer merge do ramo** ou **Fazer merge no próximo lote**.
Se as verificações ainda estiverem em execução, o botão diz **Fazer merge quando as verificações passarem**, e o Infinitary faz o merge assim que passarem.
No GitHub, as execuções de workflows que contam para um pull request são as que ele iniciou e as que um push para o próprio ramo dele iniciou; uma execução iniciada à mão ou por um horário não suspende o merge nem o deixa avançar.

Num projeto com pull requests em lote, o painel **Lotes** permite-lhe gerir os lotes à mão, e o seu imediato faz o mesmo quando lhe pedir.
**Começar agora** começa o lote em espera antes de acabar a espera entre lotes.
**Pausar** suspende os novos lotes, mesmo depois dessa espera e de um reinício, até premir **Retomar**.
Estes botões funcionam da mesma forma na janela do Infinitary noutro computador que controla o seu imediato.
**Parar** fecha o lote em verificação, depois de perguntar: as alterações voltam para o início da fila, mantêm a aprovação e esperam em pausa até as começar.
As verificações do lote ainda em execução onde o projeto está são canceladas, exceto no Bitbucket Data Center, onde é outro serviço que as executa.
**Tentar novamente** aparece em primeiro lugar num lote suspenso quando uma definição bloqueia o merge, nenhuma reparação está a tratar dele ou nada o faz avançar (a reparação parou, nenhuma verificação está em execução e não vem nenhuma correção a caminho). Volta a combinar o lote e a executar todas as verificações.
Quando nada faz avançar um lote suspenso, o seu imediato é avisado uma vez e trata disso: dá um toque à reparação, tenta o lote novamente ou diz-lhe o que o impede.
Quando uma correção aprovada para a caminho de um lote suspenso, porque a combinação falhou ou nada avançou durante cinco minutos, o seu imediato e a reparação são avisados uma vez, com o motivo.
Um lote espera pelas verificações do seu próprio pull request, mesmo que o ramo de cada alteração não tenha executado nenhuma.
Quando um lote espera duas horas sem que nenhuma verificação comece, o seu imediato é avisado uma vez e propõe uma saída. Pode ser, por exemplo, desativar **Exigir verificações nos pull requests** num projeto cujos pull requests não executam verificações.
Quando as verificações de um lote passam, o painel **Lotes** diz **a fazer merge** em vez de **a verificar**.
Se o merge falhar onde o projeto está, por exemplo durante uma falha do serviço, o Infinitary volta a tentar sempre que o consulta. Os detalhes do lote dizem quantas tentativas falharam e a última resposta que recebeu.
Quando as verificações de um lote passaram e meia hora depois o merge ainda não foi feito, o seu imediato é avisado uma vez e indica-lhe a saída adequada. Pode ser esperar, parar o lote e começá-lo de novo, ou fazer o merge diretamente onde o projeto está.
Se o merge do pull request de um lote for feito onde o projeto está, à mão ou por uma fila de merge, enquanto o Infinitary combina uma versão mais recente, as alterações que ele levava ficam registadas com o merge feito e as restantes voltam para a fila com as respetivas aprovações. Quando o Infinitary não conhece a versão cujo merge foi feito, o lote fica suspenso, e **Tentar novamente** volta a pôr as alterações dele na fila para um novo pull request.
Enquanto uma reparação está em curso ou uma correção espera pela sua aprovação, o painel **Lotes** mostra só o estado (com **Rever a correção** ou **Abrir o cartão** quando um cartão está à sua espera). As ações manuais ficam em **Definições → Projetos**, em **Intervir pessoalmente**.
O painel diz o que está a acontecer, como **em reparação há 14 min** ou **precisa de si há 14 min**, quem tem o passo seguinte e o último relatório da reparação. Só mostra a barra de verificações enquanto houver verificações em execução.
Por baixo das alterações em espera, uma linha conta quantas cabem no próximo lote, estão a ser refeitas, esperam por uma reparação, esperam por outra alteração em que assentam (indicada pela chave) ou ainda não foram verificadas. Também indica a correção de um lote suspenso que aí esteja à espera, para que as contagens somem o total de alterações em espera.
Essa linha também diz quantas estão em conflito com outra alteração ou com o ramo para onde vai o seu trabalho, não podem entrar tal como foram aprovadas, estão agora a ser testadas ou mudaram desde que as aprovou.
O resultado de cada alteração aparece assim que o teste dela termina, e fica até ao fim do teste seguinte.
As contagens mantêm-se após um reinício e depois do merge de um lote. A linha termina então com há quanto tempo a verificação foi feita, como **verificado há 8 min**, até uma nova a substituir.
Enquanto as verificações de um lote suspenso voltam a ser executadas com a correção, essa linha compara as alterações em espera com a versão dessa execução, com a marca **na execução antecipada**. Não pede a nenhuma alteração que se refaça até essa execução passar a ser a versão do lote. Sem uma execução dessas, diz quantas esperam pela reparação do lote.
O cartão de detalhes abre pelo botão do cabeçalho do painel ou pela linha de um lote, que o abre nesse lote. Diz que verificação falhou primeiro e quantas mais falharam, quem está a corrigir o lote e com que correção, e como cada alteração em espera se encaixa no próximo lote. Isso inclui a comparação com o instantâneo de um lote suspenso, sem misturar o trabalho em espera na reparação.
**Verificações** e **Alterações** ficam recolhidas por baixo, com as respetivas contagens, e as listas mais longas mostram cinco linhas até pedir as restantes.

As verificações do seu projeto podem voltar a escrever os ficheiros gerados num lote (os que o `.gitattributes` marca como `linguist-generated`). Nesse caso, uma alteração em conflito com o lote só nesses ficheiros entra na mesma.
Esses ficheiros mantêm a cópia do lote, o lote volta a escrevê-los, e a descrição do pull request em lote indica-os.

**Perguntar antes de fazer merge** decide quem faz o merge.
Está ativado num projeto novo.
Quando um tripulante propõe um merge, o modelo de decisão compara as suas diretrizes permanentes com o cartão e com a lista de ficheiros alterados, não com o diff.
Também lê o desenho de risco do cartão, por isso uma diretriz pode referir as avaliações dele. Por exemplo, “faça merge, sem perguntar, de uma alteração avaliada como baixa em tudo” ou “pergunte-me primeiro sobre qualquer alteração avaliada como alta em Desfazer”. Uma avaliação que o tripulante deixou de fora nunca conta como baixa.
Começa por ler o que a própria diretriz diz sobre o merge, por isso uma diretriz sobre a forma de fazer o trabalho, como a ordem das capturas de ecrã, não aprova nenhum merge.
Uma diretriz que só deixa fazer merge das alterações para um ramo que indica, como o de staging, não aprova nenhum merge para outro ramo, nem para esse, a menos que seja main, master, trunk ou develop.
Se uma diretriz que permite o merge de alterações sem a sua intervenção abranger esta alteração, a app faz o merge da versão proposta e mostra-lhe que diretriz seguiu.
Se as suas diretrizes disserem para perguntar, ou proibirem a app de fazer merge desta alteração, o merge espera pelo seu clique.
Uma diretriz que proíbe alguns merges, como “nunca faça merge de alterações de faturação por iniciativa própria”, também os suspende num projeto que faz merge por iniciativa própria. Aí, uma alteração também espera quando o modelo de decisão não consegue perceber se essa diretriz a abrange.
Uma reparação pode mudar trabalho que já aprovou, como a correção de um lote suspenso, refeita sobre trabalho mais recente. O novo cartão de merge é então comparado com as suas diretrizes da mesma forma, e o merge de uma correção que elas abranjam é feito sem o seu clique.
Quando nenhuma diretriz decide, aplica-se a definição do projeto.
O seu imediato também pode definir, logo no início, que uma tarefa faça merge por iniciativa própria, quando uma das suas diretrizes refere esse tipo de trabalho, como a correção de um lote suspenso. O cartão de merge continua à espera do seu clique em quatro casos: a diretriz não diz que se pode fazer merge sem a sua intervenção, ou diz para perguntar sobre a alteração; as avaliações de risco não cumprem essa diretriz; o modelo de decisão não a consegue ler com clareza; ou outra diretriz proíbe o merge. Depois de o cartão aparecer, uma mudança posterior nessa diretriz não impede o merge, mas uma nova diretriz que o proíba, sim.
Quando adiciona ou muda uma diretriz enquanto um merge aprovado por uma delas ainda espera, o modelo de decisão volta a ler essa mesma versão. O merge avança se uma diretriz ainda o permitir. Se não, espera por si, e a tarefa diz que diretriz mudou.
Desative-o, e pode ser feito merge do trabalho que passa nas verificações sem lhe perguntar.

**Mostrar uma nota quando o merge é feito sem lhe perguntar** está ativado em todos os projetos.
Ativado, o trabalho cujo merge é feito sem o seu clique deixa-lhe uma nota sobre o que mudou.
Desativado, não deixa nenhuma: o merge aparece em **Atividade**, e o registo da tarefa guarda a nota.
Tudo o que falha ou precisa de si continua a chegar como cartão, tal como uma nota que o tripulante diz que tem de ler.

**Os merges precisam de uma revisão** ativa-se automaticamente quando as regras do projeto, ou o primeiro pull request, mostram que um merge espera pela revisão de uma pessoa. Também o pode ativar ou desativar.
Enquanto estiver ativado, cada pull request abre como rascunho, e **Enviar para revisão** no cartão de merge marca-o como pronto para revisão.
O merge espera então até o Infinitary ler uma aprovação, mesmo onde o alojamento do projeto não exige nenhuma, a menos que clique em **Fazer merge sem aprovação**.
Quando o alojamento do projeto recusa rascunhos, o pull request não abre até desativar esta opção.

Com esta definição desativada, uma tarefa pode ainda enviar para revisão o rascunho que já tem, sem aprovar um merge.

**Cartões de decisão** decide quem responde aos cartões de decisão de um tripulante neste repositório.
**Perguntar-me**, a predefinição, espera por si em todos os cartões.
**Recomendar predefinições** continua a esperar por si, com as respostas recomendadas de cada cartão já escolhidas, para que baste premir uma vez a opção sugerida para as aceitar.
**Decidir automaticamente** aceita de imediato a opção sugerida e as respostas recomendadas de cada cartão, e uma nota mostra o que foi decidido; responda por baixo dela para mudar de rumo.
Os merges, os segredos, os gastos, os inícios de sessão e outros consentimentos pedem sempre a sua decisão.
Para o definir só numa tarefa, peça ao seu imediato.

**Rigor** define com que cuidado o trabalho é verificado: **Rápido**, **Padrão** ou **Cuidadoso**.
A descrição de um pull request contém a história da alteração, sem linhas ocultas.
No GitHub, uma alteração em **Cuidadoso** termina a descrição com um registo de revisão, oculto na página, só quando as verificações do projeto leem um.

Quando um projeto no GitHub ou no GitLab tem nos seus ficheiros um modelo de pull request, um tripulante preenche-o acima da história.
Omite as perguntas a que a história já responde e assinala apenas as caixas que se verificam.
Uma alteração que entra no merge num lote não tem pull request próprio, e uma revisão do pull request de outra pessoa publica um comentário; em nenhum dos dois casos o modelo é preenchido.

**Indicar a ajuda de IA** está ativado num projeto cujas alterações passam por pull requests.
Quando um tripulante revê o pull request de outra pessoa, o comentário que publica começa com uma linha a dizer que foi escrito por um tripulante do Infinitary.
Mude a linha e prima **Guardar**, ou desligue o interruptor para a deixar de fora.

## Definições a partir dos ficheiros de um projeto {#settings-from-a-projects-files}

Um repositório pode definir o seu próprio **Âmbito**, **Rigor**, **Exigir verificações nos pull requests** e **Ramo de trabalho** em `.infinitary/settings.json`, no ramo predefinido, para que todos os que trabalham nele os partilhem.
Uma definição indicada no ficheiro aparece na página do projeto com o ficheiro e a versão de onde veio, e só muda no ficheiro.
Uma alteração cujo merge não foi feito pelo Infinitary espera por **Aplicar** na página do projeto.
Veja [Ficheiros do projeto](/pt-pt/project-files/) para conhecer cada definição, um exemplo e o que fica nas Definições.

## As contas que um projeto usa {#the-accounts-a-project-uses}

Quando uma conta é limitada com **Usar em**, a página de um projeto em **Definições → Projetos** mostra uma linha **Contas**: as contas com que o trabalho dele pode ser executado, no computador onde está o seu imediato e nos seus outros computadores.
Para a mudar, abra o menu da conta em **Definições → Inteligência** e escolha **Usar em**; veja [Escolher o que cada conta faz](/pt-pt/subscriptions-and-quota/#choose-which-account-does-what).
Se nenhuma conta puder executar o projeto, o trabalho dele espera até que uma possa.

## Remover um projeto {#remove-a-project}

1. Abra o projeto em **Definições → Projetos**.
2. Prima **Remover** na última linha dele.
3. Prima **Remover** novamente para confirmar.

Remover tira o projeto da lista.
A pasta dele e as tarefas terminadas ficam.
Se o voltar a adicionar, o Infinitary usa a pasta que deixou na sua pasta de projetos em vez de clonar uma segunda cópia, e o projeto recomeça com as predefinições.
Se o projeto ainda tiver tarefas, o Infinitary indica quais são, e tem de as terminar ou abandonar primeiro.

Num projeto com vários repositórios, **Remover** tira o repositório cujo separador está escolhido, e o projeto mantém os outros.

## A seguir {#next}

- [Tarefas e tripulantes](/pt-pt/tasks-and-crewmates/)
- [Cartões e decisões](/pt-pt/cards-and-decisions/)
