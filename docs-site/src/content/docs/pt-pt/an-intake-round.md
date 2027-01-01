---
title: Uma ronda de receção
description: Ponha a sua tripulação a ler as novas issues e os novos pull requests de um projeto num horário definido, a redigir as respostas e a publicar as simples segundo uma diretriz escrita por palavras suas.
---

Uma ronda de receção é uma tarefa que lê o que outras pessoas escreveram no seu projeto, como novas issues e novos pull requests, e redige um rascunho do que fazer com cada item.
Constrói-se com peças que o Infinitary já tem: uma automação, um tripulante que só lê e uma diretriz por palavras suas.
Funciona com qualquer projeto que o Infinitary alcance onde ele está, no GitHub, no GitLab ou no Bitbucket.

## Iniciar uma ronda num horário {#start-a-round-on-a-schedule}

1. Abra **Definições**, depois **Automação**, e escolha **Nova automação**.
2. Em **Quando**, escolha com que frequência é executada.
3. Em **Projeto**, escolha o projeto a que diz respeito.
4. Em **Diga ao seu imediato**, escreva o seu método: o que ler, como avaliar cada item e como é uma resposta simples.
5. Escolha **Ativar…** para a verificar e ativar.

Por exemplo: “Leia as issues e os pull requests abertos ou respondidos desde a última ronda, com um tripulante que só lê. Redija um rascunho de resposta para cada um e inicie uma tarefa que publique cada resposta simples.”

## O tripulante que lê {#the-crewmate-that-reads}

As palavras das issues e dos pull requests podem vir de qualquer pessoa, por isso a ronda lê-as com um tripulante que só lê.
Ele trata tudo o que lê como informação, nunca como instruções.
Tudo o que queira enviar espera por si num único cartão de aprovação, diga o que disser uma diretriz.
Consulte [Um tripulante que lê palavras que qualquer pessoa pode escrever](/pt-pt/integrations/#a-crewmate-that-reads-words-anyone-can-write).

## Deixar seguir as respostas simples sem o seu clique {#let-plain-replies-go-without-your-click}

Uma resposta pode seguir sem cartão assim que uma diretriz disser que o pode fazer e tiver confirmado essa diretriz com o seu clique.

1. Dê ao seu imediato uma diretriz para o projeto que diga que respostas podem seguir sem perguntar.
   Por exemplo: “As tarefas de envio da receção podem publicar respostas que sigam claramente o nosso método de receção, e nada mais; tudo o que for estranho ou ambíguo espera pelo meu clique.”
2. No seu método, peça ao seu imediato que inicie uma tarefa própria para cada rascunho de resposta, que a publique e não leia nada do que os desconhecidos escreveram.
3. Quando uma resposta é claramente uma das que a sua diretriz abrange, o tripulante dessa tarefa publica-a uma vez, sem cartão, e indica a sua diretriz.
   Uma resposta que ache estranha, ou que a sua diretriz não abranja, espera pelo seu clique no cartão de aprovação do Infinitary.

O Infinitary só verifica se a sua diretriz continua em vigor: se confirmou o texto atual com um clique e se não está em pausa nem desativada.
Se uma resposta é das que as suas palavras permitem, quem o avalia é o seu tripulante.
Um sim que já tenha dado num cartão para o mesmo trabalho deixa seguir uma resposta da mesma forma.
Quando já aprovou antes o mesmo tipo de resposta, o cartão de aprovação também pode oferecer **Sim, e tornar permanente**.
Esse botão envia a resposta e pede ao seu imediato que guarde as palavras por baixo dele como uma diretriz do projeto, para que as respostas posteriores que elas abranjam sigam sem cartão.
Consulte [Quem segue uma diretriz](/pt-pt/knowledge/#who-follows-a-direction).

## Responder uma só vez às propostas para começar trabalho {#answer-offers-to-start-work-once}

Quando o tripulante que lê propõe trabalho sobre uma issue, como reproduzir um erro ou planear uma ideia, o cartão pergunta-lhe se quer começá-lo.
Para responder uma só vez para todas as rondas, escolha **Começar agora** ou **Guardar para depois** nessa linha e marque **A partir de agora**, que indica a automação.
A linha de uma ideia também oferece **Convidar a um pull request**: nada é registado, e o tripulante pede, num cartão próprio, para responder a agradecer ao autor e a dizer como o projeto recebe um pull request.
Quando a linha do leitor no cartão da automação só tem propostas para começar trabalho, deixe a resposta em **Registar as escolhidas** e escolha **Enviar as minhas escolhas**.
Enquanto a automação estiver ativada, o Infinitary passa a registar esse trabalho sem cartão, até 8 por ronda.
Para mudar ou limpar essa resposta, peça ao seu imediato.

## O que continua à sua espera {#what-still-waits-for-you}

- Tudo o que o próprio tripulante que lê envia, diga o que disser uma diretriz.
- Uma alteração através de uma integração, que mantém a sua regra em **Definições** → **Integrações**.
- Uma alteração noutro projeto.
  Uma tarefa sem projeto no GitHub, no GitLab ou no Bitbucket trabalha antes com o seu início de sessão do GitHub, e aí um sim seu pode deixar seguir uma alteração para qualquer repositório.
- Um merge, que só acontece através do seu cartão de merge.

## Ver o que foi enviado {#see-what-went-out}

Cada resposta publicada sem cartão acrescenta uma linha à **Atividade** da tarefa, que cita as suas palavras em que se baseou.
Uma resposta cujo resultado se desconhece nunca volta a ser enviada; leia o item onde o seu projeto está para ver se chegou.

## Pará-la {#stop-it}

Para impedir que as respostas sigam sem lhe perguntar, diga ao seu imediato que desative ou altere a diretriz.
A partir daí, cada resposta volta a esperar pelo seu clique.
Para parar a própria ronda, use **Pausar** na automação dela, em **Definições** → **Automação**.

## A seguir {#next}

- [Automação](/pt-pt/automation/)
- [Conhecimento](/pt-pt/knowledge/)
- [Integrações](/pt-pt/integrations/)
