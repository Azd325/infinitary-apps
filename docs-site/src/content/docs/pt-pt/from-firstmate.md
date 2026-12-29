---
title: Mudar do kunchenguid/firstmate
description: Traga os seus projetos, tarefas na fila, preferências permanentes e ficheiros de segredos de uma pasta do kunchenguid/firstmate para o Infinitary, sem alterar essa pasta.
---

Se tem gerido projetos com o [kunchenguid/firstmate](https://github.com/kunchenguid/firstmate) num terminal, o Infinitary pode trazer a sua configuração com duas escolhas.
A sua pasta do `kunchenguid/firstmate` nunca é alterada, por isso continua a funcionar durante a mudança e depois de terminar.

## Como funciona a mudança {#how-a-move-works}

1. Prima **Trazer os meus projetos** por baixo dos pontos de partida da primeira abertura, ou prima **Migrar uma configuração do kunchenguid/firstmate** em Definições → **Projetos** (ou execute o comando com o mesmo nome). Também pode pedir diretamente ao seu imediato, indicando o caminho da sua pasta do `kunchenguid/firstmate`.
   No computador do seu imediato, os botões e o comando abrem o seletor de pastas e preparam o pedido na caixa de mensagem, com o caminho dessa pasta, sem o enviar.
2. Um tripulante lê essa pasta e as pastas locais de segundos imediatos, se as houver, sem alterar nenhum ficheiro, e depois comunica os projetos que encontrou.
3. O seu imediato propõe esses projetos no cartão de configuração de projetos do próprio Infinitary.
   Escolha o que adicionar e ajuste as definições de qualquer projeto antes de confirmar.
4. Depois de os projetos serem adicionados, o tripulante mostra um único cartão para o resto: as tarefas na fila de cada projeto, as preferências permanentes reescritas como diretrizes, os ficheiros de segredos pelo caminho e o trabalho ainda em curso.
5. Escolha **Bring these over** para registar as tarefas mantidas, guardar as diretrizes mantidas e iniciar uma mudança de segredos para cada ficheiro mantido.

Se não indicar uma pasta, o seu imediato pede o caminho numa linha e nunca procura uma no seu disco.

## O que é trazido {#what-comes-over}

- **Projetos**: cada projeto registado com um clone local torna-se um projeto em Definições → **Projetos**, com sugestões de entrega, merge e rigor baseadas na sua configuração no `kunchenguid/firstmate`.
  Um clone limpo com um repositório remoto chega como um clone novo na sua pasta de projetos. Um projeto sem repositório remoto ou com alterações só locais é associado no sítio onde está, com uma nota a dizê-lo.
- **Tarefas na fila**: os itens na fila tornam-se tarefas planeadas, com as suas dependências e notas. Os itens suspensos à espera da sua decisão tornam-se tarefas de plano que lhe perguntam num cartão.
- **Preferências permanentes**: as preferências de `data/captain.md` e os âmbitos dos segundos imediatos são oferecidos um a um, para escolher o que se torna uma diretriz permanente.
  Uma preferência que deixasse os agentes agir sem perguntar nunca vem pré-selecionada.
- **Ficheiros de segredos**: os ficheiros `.env` são oferecidos só pelo caminho e nunca são abertos durante a mudança.
  Cada ficheiro que assinalar inicia a sua própria tarefa através dos [Segredos](/pt-pt/secrets/), onde escolhe que chaves guardar sem que nenhum agente veja um valor.

## O que fica para trás {#what-stays-behind}

- **Trabalho em curso**: por predefinição, as tarefas ativas no `kunchenguid/firstmate` ficam lá, para que dois sistemas nunca trabalhem ao mesmo tempo no mesmo ramo ou pull request.
  Quando já foi feito push de um ramo e não falta nada, também pode optar por parar esse agente e deixar que o Infinitary assuma o trabalho.
- **Histórico e relatórios**: as tarefas concluídas, os arquivos e os relatórios anteriores ficam na sua pasta do `kunchenguid/firstmate`.
- **Mecanismos sem equivalente**: os observadores, os backends de sessão, os conjuntos de worktrees e os modos de ausência são substituídos pela supervisão, pelas cópias de trabalho e pela app complementar do próprio Infinitary.
- **Pastas noutros computadores**: as pastas remotas de segundos imediatos, alcançadas por SSH, são indicadas e não lidas; adicione esse computador em [Os seus outros computadores](/pt-pt/your-other-computers/) para as trazer também.

Deixar de usar o `kunchenguid/firstmate` ou eliminar a sua pasta é sempre um passo seu, depois de concluído o trabalho em curso.

## O que substitui os seus comandos antigos {#what-replaces-your-old-commands}

O Infinitary não executa os comandos do `kunchenguid/firstmate`.
A maioria já não faz falta aqui, e o resto pede-se ao seu imediato por palavras suas.
Se enviar um por hábito, o seu imediato diz-lhe o que fazer em vez disso.

| Comando antigo | No Infinitary |
| --- | --- |
| `/bearings` | Abra **Tarefas** para ver o que está em curso, o que espera por si e o que vem a seguir, ou pergunte ao seu imediato como estão as coisas. |
| `/ahoy` | Não é preciso: a sua pilha de cartões já lhe mostra uma decisão de cada vez. |
| `/afk` | Não é preciso: o trabalho continua enquanto está fora, e os cartões chegam à [app do telemóvel](/pt-pt/iphone-and-ipad/). |
| `/quiet` | Não é preciso: só lhe chegam os cartões que precisam de si. |
| `/stow` | Não é preciso: a sua conversa e as suas tarefas são mantidas. Para manter uma preferência, diga-a ao seu imediato por palavras suas. |
| `/lavish-url` | Não é preciso: cada [cartão](/pt-pt/cards-and-decisions/) já equivale a um artefacto do Lavish. |
| `/updatefirstmate` | Não é preciso: o Infinitary procura as suas próprias atualizações, e Definições → **Geral** [mostra-as](/pt-pt/update-and-remove/). |

## Projetos numa organização que limita apps {#projects-in-an-organization-that-limits-apps}

Uma organização do GitHub pode limitar as apps que abrem os projetos privados dela, e o GitHub oculta-os ao Infinitary até a organização o aprovar.
O cartão da mudança agrupa esses projetos por organização, por isso só recebe a pergunta uma vez por cada uma, por mais projetos que tenha.
Há duas formas de avançar:

- Um dos proprietários da organização aprova o Infinitary na página do GitHub para isso.
  Um membro pode pedir essa aprovação na mesma página.
- Em alternativa, escolha **Usar o GitHub CLI** em Definições → **Integrações**, no computador onde os projetos são executados.

Até o GitHub abrir um projeto, o trabalho dele fica no `kunchenguid/firstmate`, que continua a funcionar.
Veja [Uma organização que bloqueia o Infinitary](/pt-pt/projects/#an-organization-that-blocks-infinitary) para saber mais sobre o início de sessão único e sobre uma tarefa que não pode começar.

## Desativar o manual {#turning-the-runbook-off}

O manual **Mudar do kunchenguid/firstmate** começa ativado em Definições → **Manuais**.
Desative-o lá se não pretende mudar do `kunchenguid/firstmate`; veja [Manuais](/pt-pt/runbooks/).
