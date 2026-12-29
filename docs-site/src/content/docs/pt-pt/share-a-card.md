---
title: Partilhar um cartão como link
description: Envie um cartão a qualquer pessoa como uma página web que ela pode ler e onde pode votar e deixar notas, veja no Infinitary o que as pessoas disseram e termine o link quando já não precisar dele.
---

Pode partilhar um cartão como link.
Quem tiver o link vê o cartão numa página web, desenhado como o Infinitary o desenha, num computador ou num telemóvel.
As pessoas podem votar nas opções e nos botões e deixar notas nas palavras e imagens, em direto com todos os outros que têm o link. No Infinitary, vê no cartão o que disseram.
Não há contas nem permissões: o link é o acesso.

## Partilhar um cartão {#share-a-card}

Abra o menu **⋯** do cartão, no canto superior, e escolha **Partilhar…**, logo a seguir a **Procurar neste cartão**.
Ou prima ⇧⌘S (Ctrl+Shift+S no Linux e no Windows) para partilhar o cartão que está a ver.
Num iPhone, iPad ou telemóvel Android, **Partilhar…** está no menu **⋯** do cartão, na barra superior.
O painel de partilha abre.
Nada sai do seu computador até premir **Criar link**.

O painel mostra a página que as pessoas vão ver e o que pode mudar antes de ela sair:

- **Palavras a ocultar**: selecione palavras na página e prima **Ocultar palavras selecionadas**, ou escreva-as. Ficam ocultas em todos os sítios onde aparecem.
- **Dados privados encontrados**: os caminhos de ficheiros, os nomes dos seus computadores, os endereços de e-mail e os endereços de rede ficam ocultos até os mostrar. O mesmo acontece com um valor a seguir a um nome como `API_KEY=`, `token:` ou `--password`, indicado como **Possível palavra-passe ou chave**, porque pode ser texto comum. As chaves e os tokens num formato que o Infinitary conhece nunca são mostrados.
- **Imagens**: o texto dentro de uma imagem não é detetado, por isso deixe de fora qualquer imagem que mostre algo privado. As imagens perdem os metadados ocultos, como o sítio onde foram tiradas.
- **O seu nome na página**: opcional. Ninguém o verifica.
- **Duração do link**: quantos dias o link fica aberto.

Algumas coisas nunca saem: a conversa do cartão, as suas versões anteriores, a tarefa, o projeto e o modelo, e a sua resposta.
Os ficheiros anexados ficam no seu computador, e a página só os refere pelo nome; uma gravação ou um som aparece como a sua imagem fixa.
Um cartão que execute scripts próprios mostra só uma página de aviso na web, e o painel diz-lho antes de criar o link.

Os cartões que iniciam sessão, pagam, abrem um segredo ou pedem o seu consentimento não podem ser partilhados, nem os cartões que o próprio Infinitary mostra.

## Pré-visualização em publicações e conversas {#preview-in-posts-and-chats}

Quando publica um link, as apps mostram com ele uma imagem e um título.
O painel de partilha mostra exatamente o que elas vão mostrar: o seu nome, se o cartão pede uma opinião ou é só para ler, quantas opções tem e até quando está aberto, nunca uma palavra do cartão.
Quem vir o link vê a imagem e o título, as apps podem guardá-los depois de o link terminar, e o nosso serviço de partilha pode lê-los enquanto responde a um pedido do link.

Desative **Pré-visualização em publicações e conversas** para mostrar a mesma imagem que todos os outros links; o link seguinte começa com a sua última escolha.
Um cartão que execute scripts mostra sempre essa imagem.
Para adicionar uma pré-visualização a um link que já criou, prima **Atualizar link** e depois copie o link novamente, porque o endereço dele mudou.
O painel só oferece isto enquanto o nosso serviço de partilha aceitar pré-visualizações.

## Depois de partilhar {#after-you-share}

Prima **Copiar link** e envie o link como quiser.
Num telemóvel, **Criar link** abre o menu de partilha do próprio telemóvel.

- **Atualizar link** envia a versão atual do cartão, quando este mudou depois de o partilhar. A página diz que foi atualizada.
- **Terminar link** elimina da web o cartão, os votos e as notas.
- **Mostrar o que eu decidir**: quando responde ao cartão, a votação termina e a página diz só que decidiu. Ative isto para mostrar também o que escolheu. Depois de mostrada, a decisão continua visível.

Definições → **Geral** mostra todos os links abertos em **Links de cartões**, abaixo de **Partilha**, onde pode copiar ou terminar cada um.
**Repor o Infinitary** termina primeiro todos os links abertos, e **Eliminar dados das tarefas** termina os links dos cartões que remove.

## O que quem tem o link pode fazer {#what-people-with-the-link-can-do}

Uma pessoa vê como se dividiram os votos de uma pergunta depois de votar nela; antes disso, vê só quantas pessoas votaram.
Os botões do cartão passam a **O que faria?**, por baixo do cartão, onde cada um é um voto, nunca uma ação.
Uma nota aponta para palavras selecionadas, uma parte do cartão ou um sítio de uma imagem, e outras pessoas podem responder-lhe.
Antes do primeiro voto ou da primeira nota de um navegador, uma verificação confirma que há uma pessoa ali.
O nome é opcional, e a página mostra-o sempre como não verificado.

Qualquer pessoa com o link pode denunciá-lo, e denúncias vindas de três redes colocam a página em pausa.

## O que chegou pelo link {#what-came-in-from-the-link}

Um cartão partilhado mostra quantos votos e notas tem o seu link, logo antes do menu **⋯**.
Prima-o para abrir **Pelo link**: todos os votos, com os nomes de quem votou, e todas as notas, com o seu sítio no cartão e as respostas.
**Usar na minha resposta** cita uma nota na sua resposta, e **Remover** elimina uma nota e as suas respostas da página e do Infinitary.
Os novos votos e notas alteram as contagens e não lhe enviam nenhuma notificação.
O que as pessoas escrevem chega só às suas janelas e aos seus telemóveis, nunca ao seu imediato nem à tripulação.

## Links gratuitos {#free-links}

Partilhar é gratuito por agora, dentro de limites: até 10 links abertos, cada um com uma duração máxima de 30 dias.
Na sua primeira semana de partilha, o limite é de 3 links de até 7 dias; o painel de partilha diz quando aumenta.

## Selado para que não o possamos ler {#sealed-so-we-cannot-read-it}

O cartão é selado no seu computador com uma chave que faz parte do link, depois do `#`.
Os navegadores nunca enviam essa parte, por isso o serviço de partilha guarda só aquilo que não consegue abrir.
Na primeira vez que um navegador abre um link, a página comunica-o e o serviço de partilha conta mais uma pessoa, sem endereço nem nada que identifique o link ou o navegador.
A imagem e o título em **Pré-visualização em publicações e conversas** são a única parte que consegue ler, e só enquanto responde a um pedido do link.
Veja [O que sai do seu computador](/pt-pt/what-leaves-your-computer/#a-card-you-share-as-a-link).

Uma organização pode desativar a partilha com `disableCardSharing`; veja [Gerir o Infinitary na sua organização](/pt-pt/manage-in-your-organization/).
