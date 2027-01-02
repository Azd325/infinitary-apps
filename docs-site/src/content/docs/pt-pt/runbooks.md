---
title: Manuais
description: As orientações escritas que o seu imediato e a sua tripulação seguem em cada tipo de trabalho, e como as ativar ou desativar, ler, criar ou adicionar as suas.
---

Um manual é uma orientação escrita que o seu imediato e a sua tripulação seguem num tipo de trabalho, como planear uma alteração, dar uma aula ou dar nome a commits.
Contém palavras, exemplos e imagens, e não executa nada no seu computador.
O Infinitary traz manuais próprios, e pode criar ou adicionar mais.

<img class="picture-dark" src="/pictures/runbooks-dark.webp" alt="Definições, secção Manuais: a lista Incluídos com Fluxos de trabalho comuns, Critério de entrega, Regras de teste, Níveis de rigor, Nomes de commits e PRs, Interface limpa e Programas, cada um com uma descrição curta, um botão Ver e um interruptor ativado." width="1264" height="642" />
<img class="picture-light" src="/pictures/runbooks-light.webp" alt="Definições, secção Manuais: a lista Incluídos com Fluxos de trabalho comuns, Critério de entrega, Regras de teste, Níveis de rigor, Nomes de commits e PRs, Interface limpa e Programas, cada um com uma descrição curta, um botão Ver e um interruptor ativado." width="1264" height="642" />

## Onde estão os manuais {#where-runbooks-live}

Abra **Definições** e depois **Manuais**.
Também pode procurar **Abrir Manuais** na pesquisa de comandos.

A secção tem estes grupos:

- **Incluídos** lista os manuais que vêm com o Infinitary.
- **Os seus** lista os manuais que adicionou ou criou com o seu imediato.
- **Dos seus projetos** lista, por projeto, os manuais que os seus projetos guardam nos próprios ficheiros, quando algum os tem.
- **Crie o seu** tem **A sua pasta de manuais** e exemplos do que pedir.

Cada linha mostra o nome de um manual, para que serve e o interruptor.

## Ativar ou desativar um manual {#turn-a-runbook-on-or-off}

Use o interruptor de um manual para o ativar ou desativar.
Também pode pedir ao seu imediato, por exemplo “desative Lições”.

O seu imediato segue a alteração assim que acaba o que está a fazer, e o mesmo faz cada tripulante que comece depois disso.
Um tripulante que já esteja a trabalhar mantém a orientação com que começou.

Um manual desativado não orienta ninguém, mas continua na lista, por isso pode voltar a ativá-lo.

## Os manuais incluídos {#the-built-in-runbooks}

A maioria dos manuais incluídos começa ativada.
Sete começam desativados, até os ativar: **Pull requests em lote**, **Comentários de pull requests**, **Pulsação**, **Melhoria contínua**, **Limpeza do computador**, **Arquitetura avançada** e **Verificação formal**.
**Limpeza do computador** só começa desativado numa instalação nova: se já usava o Infinitary, mantém a definição que tinha.

- **Fluxos de trabalho comuns**: como o seu imediato aborda o planeamento, a implementação, as correções e a pesquisa.
- **Critério de entrega**: como os tripulantes avaliam as verificações, as reparações e se uma alteração está pronta para o merge e como a sua descrição segue o modelo de pull request do projeto, em trabalho que passa por um pull request.
- **Regras de teste**: o que testar quando um tripulante planeia ou altera um projeto.
- **Níveis de rigor**: o que cada nível pede de uma alteração: **Rápido**, **Padrão** e **Cuidadoso**.
  Consulte [Rigor](/pt-pt/tasks-and-crewmates/#rigor).
- **Nomes de commits e PRs**: como se dá nome aos commits, aos pull requests e aos ramos de trabalho.
  Os agentes seguem primeiro as instruções do projeto e as diretrizes permanentes aplicáveis. O manual fornece as predefinições; os padrões de manuais mais antigos não rejeitam nomes.
- **Interface limpa**: o que mantém um ecrã limpo, como dizer cada facto uma só vez e dar a cada vista um único botão principal.
  Um tripulante lê-o quando o seu trabalho muda o que as pessoas veem, e uma revisão de uma alteração dessas procura as mesmas falhas e devolve as pequenas para serem corrigidas.
  Só chega a projetos com ficheiros de que se faz um ecrã e a projetos novos com dez ficheiros ou menos, por isso não tem qualquer custo para os outros projetos.
- **Programas**: para trabalho que um script pode dividir, um tripulante escreve um script curto que regista cada parte como uma tarefa própria.
- **Projetos casuais**: como o seu imediato prepara projetos pequenos, por diversão ou para uso pessoal.
  Consulte [O que pode pedir](/pt-pt/what-you-can-ask-for/#a-small-project-for-fun).
- **Lições**: orientações e partes de cartão para aprender um tema ao longo de vários dias.
  Consulte [O que pode pedir](/pt-pt/what-you-can-ask-for/#a-subject-learned-across-days).
- **Pull requests em lote**: faz o merge das suas alterações aprovadas em conjunto, num único pull request em lote, para que as verificações sejam executadas uma só vez.
  Ative-o para poder escolher pull requests em lote para um projeto em Definições → **Projetos**.
  O painel **Lotes** pode iniciar, pausar, retomar e parar os lotes de um projeto.
  Consulte [Projetos](/pt-pt/projects/#how-changes-reach-your-project).
- **Comentários de pull requests**: um tripulante responde aos comentários no seu pull request até ao merge.
  Faz por si as correções claras e apresenta-lhe as duvidosas como uma escolha.
- **Itens de trabalho externos**: quando um trabalho responde a uma issue, um ticket ou um pedido mantido fora do Infinitary, uma tarefa própria responde a esse item e fecha-o depois de o trabalho ser entregue.
  Cada resposta ou fecho espera pelo seu clique, a menos que o tenha permitido.
  Também define o que um tripulante que lê uma issue pode propor e as escolhas que o cartão lhe dá, como **Convidar a um pull request** para uma ideia: nada é registado, e o tripulante pede para responder, à maneira do projeto, que um pull request é bem-vindo.
  Consulte [Um passo que espera por trabalho](/pt-pt/tasks-and-crewmates/#a-step-that-waits-on-work).
- **Pulsação**: quando um trabalho iniciado não avança de facto durante 2 horas, ou depois de um longo período sem atividade, o seu imediato vê o que o está a bloquear, fá-lo avançar ou pergunta-lhe uma vez.
  Volta a ver sempre que essa espera duplica, e nunca traz à baila trabalho que adiou, a menos que algo nele tenha mudado.
  Quando algo fora do controlo da sua tripulação, como um serviço que recusa todos os pedidos, bloqueia trabalho em curso há mais de um dia, diz-lhe uma vez o que o bloqueia, há quanto tempo, e as formas de contornar o problema, com o custo de cada uma.
  Traz uma automação que pode pausar em Definições → **Automação**, e desativar o manual remove-a.
- **Melhoria contínua**: revisões de como correu o seu trabalho, que propõem alterações à sua configuração, cada uma num só cartão em que escolhe o que acontece a cada constatação.
  Traz uma revisão semanal da tripulação às segundas-feiras de manhã e um cartão de planeamento. Nesse cartão, o seu imediato propõe para cada um dos seus projetos de código uma revisão do desenvolvimento, uma revisão da arquitetura e a manutenção do backlog, cada uma no seu dia da semana.
  Uma revisão só lê e não muda nada até escolher; desativar o manual remove as suas automações.
- **Limpeza do computador**: uma análise só de leitura, depois de a autorizar, e um cartão para escolher que restos parar.
  Consulte [O que pode pedir](/pt-pt/what-you-can-ask-for/#a-look-at-a-computer-under-strain).
  Enquanto está ativado, o Infinitary também vigia o serviço de alterações de ficheiros do macOS em cada Mac e, quando esse serviço usa demasiada memória, mostra um cartão que oferece **Reiniciar e manter sob controlo**. Enquanto está desativado, o Infinitary não verifica de todo esse serviço.
  Ao desativá-lo, aparece um cartão que propõe remover o reinício automático de cada Mac em que está ativado.
- **Trazer segredos**: como um tripulante traz segredos de outra ferramenta para os **Segredos** sem que nenhum agente veja um valor.
  Um tripulante só o lê durante uma transferência dessas.
  Consulte [Segredos](/pt-pt/secrets/).
- **Mudar do kunchenguid/firstmate**: como o seu imediato e um tripulante passam projetos, trabalho na fila, preferências permanentes e ficheiros de segredos de uma pasta do `kunchenguid/firstmate` para o Infinitary, sem alterar essa pasta.
  Consulte [Mudar do kunchenguid/firstmate](/pt-pt/from-firstmate/).
- **Feedback**: escreva `/feedback` e algumas palavras em qualquer caixa de mensagem, e um tripulante redige uma issue para o criador do Infinitary, que lê e publica pela sua mão.
  Leva factos sobre a app e o seu sistema, nunca os seus nomes, caminhos ou projetos.
- **Partilhar**: prima **Partilhar** num painel ou manual que criou, ou peça ao seu imediato, e um tripulante prepara-o para que qualquer pessoa o possa adicionar.
  Um só cartão mostra todos os ficheiros e a ficha tal como ficarão públicos, e nada é enviado antes de premir **Partilhar publicamente**.
  Um painel só é partilhado com duas imagens dele, uma escura e uma clara, que o Infinitary desenha com dados inventados; quando não as consegue desenhar, o cartão diz porquê e nada é partilhado.
- **Arquitetura avançada**: mapeia as partes de um projeto e a forma como se ligam, e mostra o que uma alteração muda nesse mapa.
  É experimental.
- **Verificação formal**: aplica-se quando uma alteração cria ou muda uma regra que tem de se cumprir em todos os casos, como quem pode fazer o quê ou por que ordem as coisas podem acontecer. Um tripulante verifica essa regra no código real do seu projeto com o método mais forte que sirva: uma prova, uma verificação de todas as ordens de eventos ou de todos os casos até um limite ou, em último caso, muitos casos gerados. O cartão de merge indica a regra, como foi verificada e o que ficou por verificar.
  O cartão mostra-o num bloco com o título Formal verification, que lista cada regra numa linha que começa, em inglês, pela forma como foi verificada, como Property test, 2,000 cases tried, e só diz Proof quando há uma prova a sério. Prima uma linha para ver o que a verificação encontrou; cada ponto por verificar tem a sua própria linha Not checked, e o rodapé do cartão conta as regras verificadas.
  Uma alteração sem nenhuma regra dessas custa uma linha no relatório.
  É experimental.

O Infinitary não o deixa desativar **Pull requests em lote** enquanto um projeto usar pull requests em lote, e indica esse projeto.

## Ler um manual {#read-a-runbook}

Prima **Ver** ao lado de um manual incluído.
Abre uma cópia só de leitura da pasta do manual no seu computador.
Para mudar a forma como um manual incluído funciona, peça ao seu imediato que o torne seu, como se explica abaixo.

## Criar o seu {#make-your-own}

Peça ao seu imediato, por palavras suas.
**Crie o seu**, nas Definições, dá exemplos, como:

- “Dê a cada tripulante uma skill para escrever notas de versão em linguagem simples.”
- “Crie um manual que diga ao imediato que prefiro respostas curtas.”

Um tripulante escreve o novo manual em **A sua pasta de manuais**.
Aparece em **Os seus** e fica logo ativado, a menos que tenha pedido que começasse desativado.

**Abrir pasta** abre **A sua pasta de manuais** no seu computador.
Uma alteração a um manual nessa pasta chega ao seu imediato e à sua tripulação da mesma forma que um interruptor.

Um manual seu pode trazer automações, por exemplo “Crie um manual que reveja a minha semana todas as segundas-feiras de manhã.”
Enquanto está ativado, cada uma aparece em Definições → **Automação** como vinda com o manual, e pode pausá-la aí.
Desativar o manual remove-as, e voltar a ativá-lo trá-las de volta com o histórico.

Um manual sobre um tipo de ficheiro pode limitar-se aos projetos que o têm, por exemplo “Crie um manual com as nossas regras de base de dados, só para projetos com ficheiros SQL, e faça com que as revisões as confirmem quando uma alteração mexer num deles.”

Um manual também pode acrescentar a sua própria secção aos cartões de merge.
Guarda na própria pasta um esquema do que o tripulante fornece e dois modelos, um para o cartão e outro para o pull request.
Peça um ao seu imediato, por exemplo “Crie um manual que acrescente uma secção Leitor de ecrã aos cartões de merge, com cada página lida em voz alta.”
O cartão de merge seguinte mostra a secção, sem atualizar o Infinitary.
Um manual pode redesenhar da mesma forma a tabela Live validation do cartão de merge, por exemplo “Crie um manual que mostre Live validation com uma linha por cenário.”
O Infinitary preenche-a a partir do seu próprio registo do que foi verificado na validação real, por isso nunca é o tripulante a escrevê-la.
Também pode redesenhar a lista de verificações em Checked e a secção recolhida How it was checked, por exemplo “Crie um manual que mostre as verificações numa tabela.”
O tripulante continua a escrever as verificações que fez, e o Infinitary desenha-as com os modelos do manual.

## Tornar seu um manual incluído {#make-a-built-in-runbook-yours}

Peça ao seu imediato que copie um manual incluído, por exemplo “Copie Fluxos de trabalho comuns e faça com que planeie sempre antes de implementar.”

1. O seu imediato copia o manual inteiro para **A sua pasta de manuais**, com um nome novo.
2. A cópia aparece em **Os seus** e começa desativada, por isso ainda nada muda.
3. Altere a cópia, ou peça ao seu imediato que a altere.
   Regras de teste, Níveis de rigor e Nomes de commits e PRs guardam regras à parte, mais curtas, para os tripulantes que alteram os seus projetos, nos ficheiros cujo nome começa por `builder`.
   Faça a sua alteração também aí, ou esses tripulantes não a seguem.
4. Ative a cópia.
   O manual incluído desativa-se ao mesmo tempo.

O manual incluído fica como estava.
Para voltar atrás, desative a sua cópia e ative o manual incluído.

## Adicionar um manual que alguém partilhou {#add-a-runbook-someone-shared}

Peça ao seu imediato que adicione um manual a partir de um endereço web ou de uma pasta, por exemplo “Adicione o manual que está num endereço web ou numa pasta que alguém partilhou.”

Também pode pedir um da lista pública de manuais que as pessoas partilham, por exemplo “Encontre um manual para notas de reuniões diárias.”
O seu imediato propõe o que encontrar, e o cartão indica então a conta do GitHub do autor e a versão publicada na lista.
Definições → **Comunidade** mostra a mesma lista, com **Adicionar** ao lado de cada item.

Nada é adicionado até responder ao cartão, que tem o nome do manual no título, como “Adicionar Release notes?”.
O cartão indica de onde vem o manual, quem o fez, o que alcança e os manuais incluídos que desativa.

- **Adicionar** adiciona o manual e ativa-o.
- **Não adicionar** recusa-o e apaga o que foi obtido.

Um cartão que põe de lado mantém a proposta à espera.
Uma atualização de um manual adicionado volta a perguntar-lhe, e [Atualizar ou remover o que adicionou](/pt-pt/panels/#update-or-remove-what-you-added) explica como fica a saber dela.

Para remover um manual adicionado, prima **Remover** na linha dele em **Definições**, **Manuais**, ou peça ao seu imediato que o remova pelo nome.
Um manual incluído que ele tenha desativado fica desativado até o voltar a ativar.

Só um manual incluído ou um dos seus traz automações. Por isso, um manual adicionado ou de um projeto que as contenha mostra o motivo, sem interruptor, e não orienta ninguém.

Um manual em **Os seus** que o Infinitary não consegue ler mostra o motivo, sem interruptor, e não orienta ninguém até ser corrigido.

## Um manual de um projeto {#a-runbook-from-a-project}

Um repositório pode guardar manuais para o seu próprio projeto na pasta `.infinitary` (consulte [Ficheiros do projeto](/pt-pt/project-files/#runbooks)).
Cada um aparece em **Dos seus projetos**, com o repositório e a versão de onde vem, e começa desativado.

Ative-o e um cartão pergunta-lhe primeiro, por exemplo “Adicionar Release?”.
Indica o repositório e a versão, o que o manual alcança e os manuais incluídos que desativa nesse projeto.
**Adicionar** ativa-o; a partir daí, orienta o seu imediato e, da tripulação, só a das tarefas desse projeto.

Uma alteração ao manual de que tenha feito merge com o cartão de merge entra em vigor automaticamente.
Qualquer outra alteração aparece por baixo do manual com cada ficheiro alterado, **Antes** e **Depois**, e **Aplicar**; a versão que adicionou continua a orientar até aplicar a alteração.

## A partir de outro computador {#from-another-computer}

Num computador que controla o seu imediato à distância, os interruptores mudam os manuais no computador onde está o seu imediato.
**Ver** e **Abrir pasta** listam os ficheiros desse computador, para os poder ler nesta janela sem os alterar.
Consulte [Os seus outros computadores](/pt-pt/your-other-computers/).

## Usar o teclado {#use-the-keyboard}

Tab chega a cada botão **Ver** e a cada interruptor.
A pesquisa de comandos tem **Abrir Manuais** e **Abrir a sua pasta de manuais**, e pode dar uma tecla a qualquer um deles em Definições → **Teclado**.
Consulte [Teclado](/pt-pt/keyboard/).
