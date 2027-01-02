---
title: A sua primeira tarefa
description: Uma tarefa passo a passo, desde escrever o que quer até fazer merge da alteração.
---

Esta página acompanha um pedido do princípio ao fim.
Parte do princípio de que já ligou uma subscrição e adicionou o seu projeto.
Se não, comece por [Primeira abertura](/pt-pt/first-launch/).

## 1. Diga o que quer {#1-say-what-you-want}

Escreva o seu pedido na caixa de mensagem, na parte de baixo da janela, e envie-o.
Escreva-o como o faria a uma pessoa: o que quer e tudo o que for importante para si.
Por exemplo: “No site, torne o botão de registo mais fácil de ver no telemóvel.”
[O que pode pedir](/pt-pt/what-you-can-ask-for/) mostra outros tipos de pedido.

Também pode falar em vez de escrever, ou juntar imagens e ficheiros.
Veja [O imediato](/pt-pt/the-first-mate/).

## 2. O seu imediato recebe o pedido {#2-your-first-mate-takes-it}

A sua mensagem aparece logo por cima da caixa de mensagem.
Por baixo dela, a marca do seu imediato gira ao lado de “A trabalhar…” até a resposta dele ocupar esse lugar.
A resposta é uma frase curta que diz o que fez, como iniciar uma tarefa.

Uma pergunta a que ele próprio consegue responder volta como um cartão.
O trabalho no seu projeto torna-se uma tarefa, com uma chave como `WEB-12`, e um tripulante começa a tratar dela.
Cada pedido tem um registo em Tarefas, à direita da janela.

## 3. Um tripulante faz o trabalho {#3-a-crewmate-does-the-work}

O tripulante trabalha na sua própria cópia de trabalho do projeto, por isso os seus ficheiros ficam como estão.
Enquanto trabalha, orbita o seu imediato no meio da janela.
Com mais de 48 tripulantes, as duas órbitas desenrolam-se numa galáxia que gira devagar.
Com mais de 96, a galáxia torna-se uma rede de pontos de luz que gira devagar, com cada tripulante ligado aos vizinhos mais próximos do mesmo projeto.
Linhas curtas sobre o que está a fazer aparecem em Atividade, à esquerda.

Não precisa de ficar a ver.
Para ver mais, abra a tarefa em Tarefas ou pare o ponteiro sobre o tripulante.
Veja [Tarefas e tripulantes](/pt-pt/tasks-and-crewmates/).

Se precisar de uma decisão sua, o tripulante traz um cartão.
Num pedido maior, esse cartão pode ser um plano à espera do seu sim, antes de o tripulante começar a implementá-lo.
Responda, e o tripulante continua.

## 4. O cartão de merge {#4-the-merge-card}

Quando o trabalho está feito e verificado, o tripulante traz um cartão de merge.
Conta toda a história da alteração:

- **Porquê**, numa frase.
- **O que mudou**, em poucos pontos curtos.
- Imagens de **Antes** e **Depois** de cada ecrã em que a alteração mexe.
- O que o tripulante verificou, e como.
- Um pequeno desenho do risco da alteração, no canto superior direito do cartão.

Clique numa imagem para vê-la maior.
Pare o ponteiro sobre um ponto do desenho do risco para ler o que avalia e porquê.
Veja [Cartões e decisões](/pt-pt/cards-and-decisions/) para saber mais sobre como ler um cartão.

## 5. Fazer merge {#5-merge-it}

Leia o cartão e escolha:

- **Fazer merge do pull request** faz merge da alteração onde o seu projeto está.
  Num projeto guardado apenas no computador onde está o seu imediato, o botão diz **Fazer merge do ramo**.
- **Rever com cuidado**, num pull request, pede primeiro uma revisão independente.
  Quando a revisão é aprovada, volta um novo cartão de merge.
- **Descartar** pede confirmação antes de terminar a tarefa sem fazer merge.
  O seu trabalho fica guardado.

Se as verificações ainda estiverem em execução, o botão diz **Fazer merge quando as verificações passarem**.
Clique nele, e o Infinitary faz merge assim que passarem.
Se as verificações falharam, o botão diz **Fazer merge depois de corrigir os erros**.
Clique nele, e o Infinitary faz merge quando os erros estiverem corrigidos e as verificações passarem.

Numa alteração que vai entrar num lote, **Fazer merge mesmo assim** permite-lhe aceitar as verificações falhadas indicadas no cartão, só para esta versão do ramo.
O lote executa, ainda assim, as suas próprias verificações.

Para pedir antes uma alteração, escreva no campo do cartão, que diz “algo a acrescentar?”, e prima **Chat**.
O tripulante responde numa conversa ao lado do cartão e atualiza o cartão quando termina.

## 6. Depois do merge {#6-after-the-merge}

A tarefa fecha-se e passa para Concluídas em Tarefas.
O registo dela guarda o que pediu, o que mudou, as provas e o que decidiu.

Se a alteração precisar de algo que só pode ser feito por si depois do merge, o cartão de merge di-lo a seguir à descrição da alteração, em “Depois do merge, tem de…”.
Veja [Cartões e decisões](/pt-pt/cards-and-decisions/).

## Fazer merge sem perguntar {#merging-without-asking}

Um projeto pergunta antes do merge até dizer o contrário.
Para que o merge do trabalho concluído seja feito assim que passar nas verificações, desative **Perguntar antes de fazer merge** para esse projeto em Definições → Projetos.
Continua a receber um cartão com a história da alteração depois do merge.
