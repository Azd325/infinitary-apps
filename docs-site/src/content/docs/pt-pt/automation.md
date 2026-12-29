---
title: Automação
description: Dê ao seu imediato uma instrução executada num horário ou quando algo acontece, e pause, altere ou consulte qualquer uma nas Definições.
---

Uma automação é uma instrução que o seu imediato recebe num horário definido.
Escreve o que quer dizer ao seu imediato e escolhe quando.
Quando chega a hora, o seu imediato recebe a instrução e age como se tivesse acabado de a enviar.

Pode criar uma nas Definições, ou dizer ao seu imediato o que executar e quando.

## Onde estão as automações {#where-automations-live}

Abra **Definições** e depois **Automação**.
Também pode procurar **Abrir Automação** na pesquisa de comandos.

A lista à esquerda mostra todas as automações com o seu estado:

- **Em execução** é executada na próxima hora marcada.
- **Rascunho** está guardada, mas nunca é executada até a ativar.
- **Pausada** mantém as definições, mas não é executada.
- **Concluída** é uma automação de uma só vez que já foi executada e está à espera de que o seu imediato a trate.

Escolha uma automação para a ler ou alterar.
**Pesquisar automações** encontra uma pelo nome, pela instrução ou por quando é executada.

## Criar uma automação {#make-an-automation}

1. Abra **Definições**, depois **Automação**, e escolha **Nova automação**.
2. Dê-lhe um **Nome**, como “Revisão semanal”.
3. Em **Quando**, escolha com que frequência é executada.
4. Em **Projeto**, escolha o projeto a que diz respeito, ou deixe **Sem projeto**.
5. Em **Diga ao seu imediato**, escreva a instrução.
6. Escolha **Guardar rascunho** para a deixar para mais tarde, ou **Ativar…** para a verificar e ativar.

**Pré-visualização** mostra as próximas três vezes em que será executada e a instrução tal como o seu imediato a vai receber. Numa automação com **A resposta muda**, **Ler uma vez**, em **Pré-visualização**, faz a leitura uma vez e mostra as primeiras 10 linhas da resposta e quantas são; não guarda nada.
Nada é enviado.

## Quando é executada {#when-it-runs}

- **Repete-se** é executada a intervalos de tantos minutos, no máximo a cada 15 minutos.
- **Todos os dias** é executada a uma hora do dia.
- **Nos dias escolhidos** é executada nos dias da semana que escolher, a uma hora do dia.
- **Adicionar uma hora** dá a **Todos os dias** ou **Nos dias escolhidos** outra hora do dia, a pelo menos 15 minutos das outras, para que uma só automação e as suas notas sirvam várias execuções por dia.
- **Uma vez** é executada numa só data e hora.
- **Quando algo acontece** é executada sempre que acontece algo novo, como **Uma tarefa termina**, **O trabalho chega a uma tag** ou um evento de algo que ligou nas Definições.

**O trabalho chega a uma tag** acontece quando uma das tags do seu projeto contém todo o trabalho com merge feito das tarefas que indicar, e diz qual é a tag. Pode indicar um padrão de nome, como `^v[0-9]`, para só contarem as tags cujo nome corresponda. O Infinitary verifica a cada 5 minutos, e uma tag criada enquanto a app estava fechada conta na verificação seguinte.

**A resposta muda** vigia uma leitura de algo que ligou, como um caminho do GitHub, uma ferramenta de um servidor MCP ou uma leitura do Google, e só é executada quando a resposta difere da última verificação. Cada execução lista as linhas acrescentadas e quantas saíram. **Avisar quando** escolhe qualquer alteração ou só linhas novas, e **Depois de uma execução** espera 15 minutos antes da verificação seguinte ou avisa de todas as alterações. O Infinitary verifica a cada minuto no GitHub e no GitLab e a cada 5 minutos no Bitbucket e no Google, e espera o tempo que o serviço pedir. Uma leitura que lhe pergunta primeiro só é feita depois de ativar a automação.

Em **Quando**, o Infinitary diz quanto uma automação custa.
Cada execução de **Repete-se**, **Todos os dias**, **Nos dias escolhidos** ou **Uma vez** é uma resposta do seu imediato, mesmo quando nada mudou: a cada 15 minutos são cerca de 96 respostas por dia.
Uma automação com **A resposta muda** verifica sem custos para o seu plano, e só uma alteração gasta uma resposta, no máximo 4 por hora com **Esperar 15 minutos**.
Para saber de alguma coisa em menos de 15 minutos, vigie a resposta em vez de repetir uma verificação.

Uma automação diária ou semanal mantém o **Fuso horário** que escolher, por isso é executada à mesma hora onde quer que esteja o seu computador.

Cada botão de **Inserir**, por baixo da instrução, põe nela um detalhe, como a hora para que estava prevista.
Cada detalhe é preenchido quando a instrução é enviada.

## Ativá-la {#turn-it-on}

Uma automação nova criada nas Definições começa como rascunho.
Um rascunho nunca é executado.

Quando escolhe **Ativar…**, a página mostra o que vai acontecer antes de alguma coisa ser executada:

- quando é executada e em que fuso horário,
- o projeto e a instrução exatamente como o seu imediato a recebe,
- as próximas vezes em que é executada,
- quanto custa em respostas do seu imediato,
- o que envia: a instrução e os detalhes do horário vão para a sua subscrição de IA e ficam na conversa do seu imediato, e nada mais ganha novos acessos,
- o que acontece quando uma hora marcada passa em falta.

Escolha **Ativar** para a iniciar, ou **Voltar** para regressar sem mudar nada.

O seu imediato também pode criar automações.
Uma automação repetida que o seu imediato cria por iniciativa própria fica como rascunho até a ativar.

## Pausar, alterar ou eliminar {#pause-change-or-delete}

- **Pausar** interrompe uma automação em execução.
  Uma instrução que ainda não tinha entregado é retirada.
- **Retomar** volta a iniciá-la a partir da próxima hora marcada.
  Não recupera o tempo em que esteve pausada.
- **Pausar todas** pausa de uma vez todas as automações em execução.
  Não mexe nos rascunhos.
  Também pode procurar **Pausar todas as automações** na pesquisa de comandos.
- **Eliminar** e, depois, **Eliminar de vez** remove-a com o seu histórico.
  As tarefas e os cartões a que deu origem ficam.

Uma automação trazida por um manual, como a da Pulsação, pode ser pausada e retomada, mas não alterada nem eliminada.
Desaparece quando desativa o manual dela em **Definições** e depois **Manuais**.

## Automações a partir dos ficheiros de um projeto {#automations-from-a-projects-files}

Um projeto pode guardar automações junto do código, numa pasta `.infinitary` na raiz do repositório.
Cada automação é composta por dois ficheiros em `.infinitary/rules`: um ficheiro `.json` com o nome e quando é executada, e um ficheiro `.md` com a instrução.
O Infinitary lê-os do ramo predefinido do projeto e lista-os aqui como rascunhos, que só são executados depois de os ativar.
Para alterar uma, altere os ficheiros dela: uma alteração cujo merge não foi feito pelo Infinitary espera por **Aplicar** na página da automação.
Consulte [Ficheiros do projeto](/pt-pt/project-files/#automations) para ver um exemplo, todos os horários e os seus limites.

## Quando o Infinitary está fechado {#when-infinitary-is-closed}

As automações só são executadas enquanto o Infinitary está aberto e o computador não está suspenso.
Se passar uma hora marcada enquanto está fechado, a automação é executada uma vez quando o Infinitary voltar a abrir, e a instrução diz quantas execuções se perderam.

## Histórico {#history}

Na página de uma automação, o separador **Histórico** lista as execuções, da mais recente para a mais antiga.
Cada execução mostra em que ponto está:

- **A aguardar**: o seu imediato ainda não a tratou.
- **A tentar novamente**: o seu imediato ainda não a pôde receber, e está a ser feita nova tentativa.
- **Tratada**: o seu imediato tratou-a.
- **Cancelada**: foi retirada antes de o seu imediato a ler, por exemplo porque pausou a automação.

Uma execução tratada mostra o que o seu imediato encontrou, a seguir a **Encontrado:**, e, em **Resultou em**, as tarefas e os cartões a que deu origem.
O histórico guarda as execuções durante 30 dias.

## O que as tarefas dela lhe trazem {#what-its-tasks-bring-you}

As tarefas a que uma automação dá origem respondem perante o seu imediato, não perante si.
Isso abrange as tarefas que o seu imediato inicia para uma execução e as que regista mais tarde a partir dos relatórios delas.
Não mostram nenhum cartão só para lhe dizer que terminaram, e nenhuma espera pelo seu **Concluído**.
Um cartão de uma delas só pede aquilo que só pode ser dado por si, como um sim ou uma escolha, ou conta-lhe algo que deve ver.
Os cartões de merge continuam a chegar-lhe.

Uma automação mostra as perguntas das suas tarefas num só cartão, com o nome da automação e a hora a que foi executada.
Cada linha indica a tarefa que pergunta, com a escolha da sua tripulação já marcada.
Mude as escolhas que quiser e depois escolha **Enviar as minhas escolhas**, ou **Agora não** para responder que não a todas as linhas.
Uma execução posterior acrescenta as suas linhas ao mesmo cartão enquanto não lhe tiver respondido.
Uma pergunta que veio de uma alteração separada feita por uma das tarefas, ou que uma tarefa faz depois da sua resposta no cartão dela, recebe um cartão próprio.
O cartão aceita até oito respostas de cada vez, menos quando as perguntas são longas; as restantes esperam numa secção recolhida e aparecem a seguir.

Se quiser o resultado de uma tarefa num cartão, como um resumo da manhã, diga-o na instrução da automação.
Se iniciar uma destas tarefas por iniciativa própria, o resultado volta para si.

## Notas {#notes}

Uma automação pode ter **Notas** que as execuções escrevem para as seguintes, para que a próxima comece mais depressa.
Quem as edita é um tripulante numa tarefa a que a automação deu origem, e também as pode editar pela sua mão.
Quando duas das tarefas as editam ao mesmo tempo, a primeira edição é guardada, e as linhas que a segunda acrescentou passam para a tarefa seguinte, que as integra.
Um [tripulante que lê palavras que qualquer pessoa pode escrever](/pt-pt/integrations/#a-crewmate-that-reads-words-anyone-can-write) lê-as no pedido que recebe, mas nunca as escreve.
São conselhos, nunca instruções.
**Versões anteriores** mostra cada versão passada e quem a escreveu.

## Continuam em execução {#kept-running}

Por baixo da lista, **Continuam em execução** mostra rotinas que um tripulante configurou a seu pedido e que continuam a ser executadas depois de a tarefa fechar ou mudar para outro computador.
**Verificar** vê se uma rotina ainda está em execução, e **Remover** retira-a.

## O painel Automação {#the-automation-panel}

Assim que tiver uma automação, o painel **Automação** aparece na lateral da janela.
Lista o estado e a próxima execução de cada automação.
Clique numa para a abrir nas Definições.
Consulte [Painéis](/pt-pt/panels/).
