---
title: Cartões e decisões
description: Como o seu imediato e a sua tripulação lhe trazem respostas e decisões em cartões, e como responder-lhes.
---

Um cartão é a forma como o seu imediato ou um tripulante lhe traz alguma coisa.
Traz uma resposta, uma constatação ou uma decisão, com as provas que a sustentam.
Os cartões aparecem no meio da janela, por cima do seu imediato.

## A pilha {#the-stack}

Quando há mais de um cartão à espera, formam uma pilha e vê um de cada vez.
Um cartão novo chega sem afastar aquele que está a ler.
Entre cartões do mesmo tipo, vêm primeiro os das tarefas mais urgentes e depois os mais antigos. Quando a prioridade de uma tarefa muda, os cartões reordenam-se sem mover o que está a ler.

- **Mostrar o próximo cartão**: ⇧⌘] (Ctrl+Shift+] no Linux e no Windows).
- **Mostrar o cartão anterior**: ⇧⌘[ (Ctrl+Shift+[ no Linux e no Windows).

Para encontrar um cartão diretamente, abra a pesquisa de comandos com ⌘K (Ctrl+K no Linux e no Windows) e escreva algumas palavras do título, do título da tarefa, do projeto ou da chave da tarefa. Não têm de ser exatas: “disconnecting” encontra um cartão sobre “disconnect”.
Aparecem primeiro os cartões que têm mais das suas palavras e depois os que têm menos.
Selecione o cartão em **Cartões** e prima Enter para o trazer para a frente, mesmo que o tenha posto de lado ou que o foco no projeto o esteja a ocultar.
Uma pergunta dentro do cartão de uma automação traz esse cartão para a frente, e um cartão que espera fora da pilha diz quando volta.
Escolha **Ir para um cartão** na pesquisa de comandos para listar todos os cartões abertos sem escrever um filtro.

Uma tarefa com um cartão à sua espera aparece em À sua espera, em Tarefas.
As teclas desta página são as padrão; [Teclado](/pt-pt/keyboard/) lista todas as teclas, para cada conjunto de teclas que pode escolher.

## A que projeto pertence um cartão {#which-project-a-card-is-about}

Um cartão sobre uma tarefa começa a linha de cima com a chave da tarefa, como `WEB-12`.
A parte do projeto, `WEB`, é mais viva do que o número, para ver num relance que projeto enviou o cartão.
Aponte para a parte do projeto, ou chegue a ela com Tab, para ver o nome do projeto e quantas das tarefas dele estão à sua espera, em curso ou paradas. Se o projeto tiver mais de um repositório, vê também os repositórios.
Aponte para o número para ver o resumo da tarefa.
Clicar em qualquer das partes, ou premir Enter nela, abre a tarefa.
Uma chave de tarefa no texto de um cartão, na conversa dele ou no painel Atividade divide-se da mesma forma, e as partes funcionam de igual modo.
Um cartão escrito pelo seu imediato não indica nenhuma tarefa na linha de cima. Em vez disso, indica os projetos das tarefas em que age ou que menciona, como `APP · WEB · first mate`, e uma contagem como `+1` para os projetos além dos dois primeiros.
Aponte para um projeto, ou chegue a ele com Tab, para ver o resumo; clicar nele abre a tarefa desse projeto.

## A lista {#the-list}

Para ver de uma só vez todos os cartões à espera, prima **Lista** no seletor à esquerda dos números dos cartões, ou ⇧⌘U (Ctrl+Shift+U no Linux e no Windows).
Também pode pedir ao seu imediato que alterne entre a lista e a pilha.
O seletor tem três partes, **Lista**, **Pilha** e **Conversa**, e destaca a vista em que está; ⌥⌘← e ⌥⌘→ mostram a vista à esquerda ou à direita dessa.
Em repouso, mostra só a vista em que está; as outras duas aparecem quando o ponteiro ou o teclado chega ao seletor.
Cada cartão passa a ser uma linha, pela mesma ordem da pilha, com o tipo, a chave da tarefa, o título e a hora a que chegou. Um ponto azul marca um cartão que ainda não leu. Um ponto laranja marca um cartão cujo tripulante está a trabalhar agora; substitui o ponto azul, mas o título continua vivo e a negrito.
Prima uma linha, ou vá até ela com ↑ e ↓ e prima Enter, para abrir o cartão.
Depois de responder ou de pôr o cartão de lado, a lista volta com o cartão seguinte selecionado; Esc ou **Lista** no seletor volta sem responder.
Sob o ponteiro, uma linha oferece **Pôr de lado**, e uma nota oferece também o seu próprio visto, para a poder tratar sem a abrir.
O sinal de menos no canto superior direito da barra de título da lista põe todos os cartões de lado de uma vez, tal como ⌥⇧⌘M (Ctrl+Alt+Shift+M no Linux e no Windows), para desimpedir o meio da janela.
Os cartões que pôs de lado ficam recolhidos ao fundo da lista.
Prima **Pilha** para voltar a ver um cartão de cada vez; a app lembra-se da sua escolha.

## Lado a lado numa janela larga {#side-by-side-on-a-wide-window}

Numa janela larga, a lista, o cartão e a conversa aparecem lado a lado, em colunas, sempre que o meio da janela ficaria vazio ao lado de um cartão.
Com espaço para duas colunas, a lista fica ao lado do cartão, e abrir a conversa mostra-a no lugar da lista; com espaço para três, ficam as três.
Só uma coluna de cada vez recebe ↑, ↓ e Enter, e a sua parte do seletor fica sublinhada: ⌥⌘← e ⌥⌘→ passam de uma coluna para outra, e ⇧⌘U (Ctrl+Shift+U no Linux e no Windows) passa entre a lista e o cartão.
Na lista, ↑ e ↓ mostram cada cartão ao lado à medida que avança, e Enter passa para o cartão.
Esc volta à coluna de onde veio; com duas colunas, Esc na conversa fecha-a e traz a lista de volta.
Um cartão maximizado continua a tapar as colunas, e Esc volta a mostrá-las.
Para manter uma vista de cada vez, desative **Mostrar as vistas lado a lado em janelas largas** em Definições, Aparência.

## Notas e decisões {#notes-and-decisions}

<img class="picture-dark" src="/pictures/window-dark.webp" alt="Um cartão de decisão no meio da janela, por cima da caixa de mensagem: uma pergunta com duas opções, o campo de resposta e os botões Recusar, Guardar e adiar, e Aprovar e implementar." width="1280" height="720" />
<img class="picture-light" src="/pictures/window-light.webp" alt="Um cartão de decisão no meio da janela, por cima da caixa de mensagem: uma pergunta com duas opções, o campo de resposta e os botões Recusar, Guardar e adiar, e Aprovar e implementar." width="1280" height="720" />

Um cartão é de um de dois tipos, indicado no topo:

- Uma **Nota** conta-lhe alguma coisa e não pergunta nada.
  O único botão é **Percebi**, ou **Concluído** quando a leitura da nota fecha a tarefa a que responde.
- Uma **Decisão** pede-lhe que escolha.
  Oferece duas ou três escolhas, e a que o autor recomenda é o botão principal.

A maioria das decisões também tem um botão discreto, **Recusar**, para terminar o cartão sem nenhuma das escolhas; escreva no campo de baixo se quiser dizer porquê.

## Responder a uma decisão {#answering-a-decision}

Prima um botão para escolher.
⌘1 (Ctrl+1 no Linux e no Windows) prime o botão principal, e ⌘2 a ⌘4 os outros.

Alguns cartões fazem mais de uma pergunta no corpo, ao lado da parte a que cada pergunta diz respeito.
Escolha uma resposta para cada uma e depois prima um botão para as enviar todas juntas.
Clicar dentro do cartão nunca envia nada por si só.
Para enviar as suas respostas sem escolher, prima ⌘Enter (Ctrl+Enter no Linux e no Windows) numa pergunta: seguem como resposta, com o que tiver escrito no campo de resposta, e o cartão fica.

- Uma pergunta mostra as opções à vista, e cada uma diz o que se ganha ao escolhê-la e aquilo de que se abdica.
  Uma lista longa de nomes semelhantes, como os seus projetos, aparece como lista pendente.
- Nada vem escolhido.
  A opção que o autor recomenda tem a etiqueta **Recomendada**.
- Numa pergunta que pode saltar, essa opção tem antes a etiqueta **Predefinida**.
  Se não mexer na pergunta, a sua resposta é a predefinida.
- Uma contagem junto dos botões diz quantas perguntas ainda precisam de resposta.
  Quando os botões não cabem numa só linha, a contagem e **Recusar** ficam ao lado do campo de resposta.
- Cada pergunta com opções termina com **Outra coisa**.
  Escolha-a e escreva a sua própria resposta no campo que se abre.

## Texto antigo e texto novo {#old-and-new-wording}

Um cartão pode pedir-lhe que confirme um novo texto para algo que já está em vigor, como uma diretriz, a instrução de uma automação, um manual ou o ficheiro de instruções de um projeto. Nesse caso, mostra o texto atual ao lado do texto proposto.
As palavras que o novo texto retira aparecem riscadas, e as que acrescenta aparecem destacadas.
Num cartão estreito, o texto proposto fica por baixo do atual.
Um texto muito longo, ou que quase nada tem em comum com o atual, aparece inteiro e sem marcas.

## O campo de resposta e a conversa {#the-reply-field-and-the-thread}

Todos os cartões, exceto o de boas-vindas, têm por baixo do corpo um campo que diz “algo a acrescentar?”.
Uma resposta num cartão mostrado enquanto o seu imediato está em baixo espera até ele voltar, e o cartão fica à vista até o seu imediato responder ali.

- Escreva no campo e prima **Chat** para enviar uma resposta sem escolher.
- Escreva no campo e prima uma escolha para enviar as suas palavras com essa escolha.

Uma resposta vai para quem escreveu o cartão.
Num cartão mostrado pelo próprio Infinitary, a resposta vai para o tripulante que o pediu ou, se nenhum o pediu, para o seu imediato.
A primeira resposta abre uma conversa ao lado do cartão, e é aí que o autor responde.
O campo e os botões do cartão passam para o fundo da conversa, com **Chat** ainda em último, depois da escolha principal.
Quando o autor altera o cartão em resposta, o cartão é revisto no mesmo lugar e a conversa di-lo.
Para recolher a conversa de volta para o cartão, prima ⌘\ (Ctrl+\ no Linux e no Windows).

O cartão fica no seu lugar enquanto o autor trabalha na sua resposta.
Um tripulante redesenha o cartão uma só vez, quando acaba.

Antes de alguém responder num cartão de um tripulante, aparece por cima do campo uma linha **a trabalhar** enquanto esse tripulante trabalha, com o que está a fazer agora.
Prima essa linha para ver a conversa do tripulante.

Quando as suas palavras numa conversa decidem o que um cartão de decisão pergunta, o autor pode marcar a resposta dele como a que resolve o cartão.
As escolhas do cartão desaparecem, e ele fica à sua frente com a marca “Resolvido pela sua resposta”, com o que ficou decidido e um único botão, **Fechar**.
As suas palavras ficam guardadas como a resposta do cartão, por isso a mesma pergunta não volta a ser feita.

Quando as suas palavras numa conversa pedem para voltar a ver um cartão mais tarde, como daqui a duas horas, amanhã de manhã ou quando outro trabalho estiver feito, o autor pode adiar o cartão até lá.
O cartão sai de À sua espera e, nesse momento, volta automaticamente o mesmo cartão, com as suas escolhas.
As suas seleções e tudo o que tiver escrito voltam com ele.
Se já o tinha visto, fica à sua frente com a marca “Adiado pela sua resposta até 16:30”, ou com o que o traz de volta, e um único botão, **Fechar**.

Quando o autor de um cartão o retira, ou o trabalho dele termina, antes da sua resposta, o que escolheu ou escreveu nele mantém-se, mesmo depois de um reinício.
O cartão diz quantas escolhas estão por enviar e mostra **Enviar as minhas respostas** ao lado de **Fechar**.
**Enviar as minhas respostas** envia-as ao autor numa só resposta; **Fechar** elimina as escolhas por enviar e envia como resposta o que escreveu.
Pode pôr esse cartão de lado sem perder nada disso, e um que já tinha posto de lado continua lá, marcado como terminado.

## Apontar para uma parte de um cartão {#pointing-at-part-of-a-card}

Para dizer de que parte de um cartão falam as suas palavras, aponte para ela.

1. Prima **Apontar para**, o ponteiro no canto superior direito do cartão, antes do menu **⋯** do cartão, ou ⇧⌘A (Ctrl+Shift+A no Linux e no Windows).
2. Clique numa parte do cartão, ou vá até ela com as setas e prima Enter.
3. Escreva um comentário, ou deixe-o vazio, e prima **Pôr na fila**.

Também pode selecionar palavras no cartão e premir **Anotar** por baixo delas.
**Copiar** fica ao lado e copia as palavras selecionadas por inteiro, tal como ⌘C (Ctrl+C no Linux e no Windows).
Um clique com o botão direito em palavras selecionadas na janela principal do Infinitary abre um menu com **Copiar**; num campo de texto, tem também **Cortar**, **Colar** e **Selecionar tudo**.
Uma página web no separador Navegador de uma tarefa, uma imagem aberta e o grafo de conhecimento mantêm o seu próprio clique com o botão direito.

Também pode mover um cursor pelas palavras de um cartão e selecionar ou responder a partir do teclado, como nos modos normal e visual do Vim.
Com as teclas do Vim ou do Tmux, premir uma tecla de movimento num cartão (`h`, `j`, `k`, `l`, `w`, `b`, `e`, `0`, `$`, `G`, ←, →, Home ou End) mostra o cursor onde clicou ou nas primeiras palavras à vista. ↑, ↓ e Espaço continuam a deslocar o cartão e levam o cursor consigo.
Com outras teclas, procure **Mover um cursor no cartão** na pesquisa de comandos (ou **Selecionar palavras no cartão** para começar logo a selecionar).
Num cartão de decisão, use `{` e `}` com Vim ou Tmux (ou **Pergunta seguinte** e **Pergunta anterior** com outras teclas) para passar de uma pergunta para outra e, depois da última, para os botões do rodapé. Espaço escolhe uma opção, Enter escolhe uma opção única e passa à pergunta seguinte, e `1` a `9` escolhem uma opção pelo número. `i` ou Enter abre um campo de texto para escrever, e Esc volta ao cursor.
A partir do cursor, prima Shift com uma seta (ou `v` com Vim ou Tmux) para selecionar palavras e aumente a seleção com as teclas de movimento (`o` troca as pontas com Vim ou Tmux). Depois prima Enter para escrever uma nota, `y` para copiar ou, com Vim ou Tmux, `V` (Shift+V) para apontar para a parte inteira.
Esc sai da seleção e volta ao cursor, e um segundo Esc oculta o cursor; depois de pôr uma nota na fila, o cursor volta ao fim dessas palavras.
Uma faixa ao fundo da janela lista as teclas ativas em cada modo.

Cada nota espera na conversa, com a marca **Não enviada** e com **Editar** e **Remover**.
**Apontar para** desliga-se depois de cada nota, por isso volte a premi-lo para a parte seguinte.
Com duas notas à espera, **Chat** passa a dizer **Enviar 2 notas** e envia-as juntas, como uma única resposta.
O autor do cartão lê cada nota com a parte para que aponta e com o lugar dela por palavras: a opção ou a linha que contém as palavras que escolheu e a pergunta ou o título por cima delas. No cartão de uma automação, lê também a tarefa em cuja linha estão.
Assim, uma nota sobre uma palavra que o cartão diz muitas vezes chega à mesma à única pergunta a que se referia.
O seu imediato só passa uma nota à tarefa ou ao item que esse lugar indica; quando o lugar pode indicar vários, pergunta-lhe na conversa do cartão a qual se referia antes de passar a nota.

### Apontar para uma imagem {#pointing-at-a-picture}

Clique numa imagem de um cartão para a ver maior.
Aí, prima **Apontar para** para marcar um lugar nela.

- Com **Caixa ou ponto**, arraste uma caixa ou prima um ponto.
- Com **Linha à mão livre**, desenhe uma única linha.
- A partir do teclado, as setas movem uma caixa, Shift com uma seta muda-lhe o tamanho e Enter escreve a nota.

Cada marca recebe um número, e a nota dela espera na conversa com uma pequena cópia da imagem.
Quando envia, o autor recebe a imagem com todas as marcas desenhadas nela.
Uma resposta leva imagens até 25 MB no total.

## Pôr um cartão de lado {#putting-a-card-aside}

Cada cartão tem no canto um sinal de menos, **Pôr de lado**.
Oculta o cartão sem lhe responder.
As suas seleções e tudo o que tiver escrito ficam com ele.
O cartão espera em À sua espera, em Tarefas, e volta quando o autor o altera.
Numa decisão, o trabalho que espera por essa decisão continua suspenso até responder ou premir **Recusar**.

- **Pôr o cartão de lado**: ⇧⌘M (Ctrl+Shift+M no Linux e no Windows).
- **Pôr todos os cartões de lado ou trazê-los de volta**: ⌥⇧⌘M (Ctrl+Alt+Shift+M no Linux e no Windows).

Enquanto um projeto está em foco, **Pôr todos os cartões de lado ou trazê-los de volta** só traz de volta os cartões desse projeto e os do próprio imediato; escolha **Todos os projetos** para trazer de volta todos os cartões postos de lado.

Para trazer um cartão de volta, clique na tarefa dele em Tarefas.
O seu imediato só põe um cartão de lado quando lho pede, e pode trazer de volta um cartão ou todos.
Pode referir-se ao cartão por palavras suas, mesmo a um já fechado, que volta só para leitura; quando as suas palavras servem para mais de um cartão, ele pergunta-lhe a qual se refere.
Um cartão mostrado dentro do cartão de uma automação move-se com esse cartão.

## Maximizar um cartão {#maximizing-a-card}

**Maximizar o cartão**, as setas mesmo antes do menos no canto de um cartão, dá-lhe toda a altura da janela para uma leitura longa; prima **Restaurar o cartão** ou Esc para voltar ao tamanho habitual.
A caixa de mensagem afasta-se enquanto um cartão está maximizado.
Os seus painéis laterais abertos ficam ao lado do cartão enquanto couber entre eles um cartão Completo, e F6 continua a chegar até eles.
Numa janela mais estreita, afastam-se e o cartão enche a janela; recolha os painéis para lhe dar a janela toda também numa janela larga.

## Quando um cartão já não faz sentido {#when-a-card-no-longer-fits}

Para cada motivo para querer um cartão fora da frente há uma forma:

- **Não, nenhuma destas**: prima **Recusar**. O cartão fecha e o autor continua sem essas escolhas.
- **Resolvido noutro lado**: escreva onde ficou resolvido e prima **Recusar**. O cartão fecha, e o autor lê esse trabalho e continua a partir dele, sem o refazer nem desfazer.
- **Já não se aplica**: escreva porquê e prima **Recusar**. O cartão fecha e o autor abandona a pergunta.
- **Ainda não**: prima **Pôr de lado**. O cartão fica oculto e o trabalho continua à sua espera.
- **Mais tarde**: na conversa, diga quando quer voltar a vê-lo. O autor adia-o e ele volta automaticamente nessa altura.
- **Falar sobre o assunto**: escreva as suas palavras e prima **Chat**. O cartão fica aberto enquanto o autor responde, o revê ou o retira.
- **Visto e arrumado**: prima **Fechar** num cartão terminado ou **Percebi** numa nota. O cartão sai do ecrã e o registo não muda.

## Procurar palavras num cartão {#finding-words-in-a-card}

Prima ⌘F (Ctrl+F no Linux e no Windows), ou escolha **Procurar neste cartão** no menu **⋯** no topo do cartão, para encontrar palavras no cartão que está no ecrã.
Escreva no campo que se abre, e os resultados destacam-se à medida que escreve.
Tanto faz usar maiúsculas ou acentos como não.
Uma contagem como “2 de 7” diz em que resultado está.

- **Resultado seguinte**: Enter ou ⌘G (Ctrl+G no Linux e no Windows).
- **Resultado anterior**: Shift+Enter ou ⇧⌘G (Ctrl+Shift+G no Linux e no Windows).
- **Fechar a procura**: Esc.

Com as teclas do Vim ou do Tmux, / abre a procura no cartão que está no ecrã, Enter passa do campo para o cartão com os resultados ainda destacados, e N e Shift+N vão para o resultado seguinte e para o anterior.

Procura no cartão inteiro: no título, no corpo, nas secções recolhidas e na conversa.
Uma secção recolhida abre-se quando o resultado está dentro dela.
Funciona da mesma forma num cartão anterior, na [conversa inteira](/pt-pt/the-first-mate/#the-whole-conversation) e no cartão de uma tarefa, exceto no separador Navegador.

## Links num cartão {#links-in-a-card}

Um endereço web num cartão abre no seu navegador predefinido quando clica nele, clica com o botão do meio, toca nele ou prime Enter nele.
Isso inclui um endereço que um tripulante escreveu como texto simples, por exemplo num passo que diz para abrir uma página de início de sessão, no seu computador e no seu iPhone ou iPad.
Funciona com endereços que começam por https:// e com endereços http:// do seu próprio computador.
Também funciona com um endereço http:// de um site da sua lista de [Sites privados](/pt-pt/the-crews-browser/#private-sites), como uma pré-visualização que outro dos seus computadores mostra em `http://macbook:8300/`, desde que `macbook` esteja na lista.
Um endereço escrito em números, como `http://192.168.1.20:8300/`, fica como texto.
Um endereço longo muda de linha dentro do cartão.
Um endereço que a app não pode abrir fica como texto, no cartão e na conversa, para nunca parecer um link que não faz nada.
Um endereço na conversa de um cartão, nas suas respostas e nas da tripulação, abre da mesma forma.

## Copiar texto de um cartão {#copying-text-from-a-card}

Quando um cartão traz texto para levar para fora da app tal como está escrito, como um rascunho de e-mail, uma resposta para colar ou um comando, esse texto fica numa caixa própria, com **Copiar** no canto superior direito.
Clique ou toque em **Copiar**, ou chegue lá com Tab e prima Enter, e a caixa inteira vai para a sua área de transferência como texto simples, com todas as linhas, linhas em branco e avanços.
O botão diz **Copiado** por um momento.
Nada é enviado: cola o texto onde o quiser.
**Copiar** funciona da mesma forma no seu computador, numa janela noutro computador, no seu iPhone, iPad e telemóvel Android, e num cartão anterior.

## Um cartão que usa a sua câmara ou o seu microfone {#a-card-that-uses-your-camera-or-microphone}

Alguns cartões usam a sua câmara ou o seu microfone, como um pequeno jogo que segue os seus movimentos ou um brinquedo de sons que o ouve.
O cartão pede primeiro: uma linha por cima dele diz o que quer, com **Permitir** e **Agora não**.
Nada se liga até escolher **Permitir** e, depois de **Agora não**, o cartão não pode voltar a pedir enquanto não o abrir de novo.
Enquanto está a ser usado, a linha mostra o que está ligado e há quanto tempo, com **Parar** e, quando tem mais de um, a escolha da câmara ou do microfone.
Quando a linha não está à vista, a barra superior mostra-o, com um botão para parar.

Desliga-se quando escolhe **Parar**, quando fecha o cartão, o põe de lado ou passa para outro, quando abre as Definições, quando a janela fica oculta e quando o computador é bloqueado ou entra em suspensão.
Nunca volta a ligar-se por iniciativa própria: da próxima vez, o cartão pede outra vez.
Uma chamada com o seu imediato, ou o ditado, tira o microfone ao cartão e, no fim, a linha propõe voltar a ligá-lo.

O Infinitary não guarda imagens nem som de um cartão.
Depois de o permitir, o cartão só envia alguma coisa quando prime algo nele.

Num Mac, o macOS também pergunta uma vez se o Infinitary pode usar a câmara, da primeira vez que escolhe **Permitir** para um cartão que a quer.
Um site a que permite a câmara no [navegador da tripulação](/pt-pt/the-crews-browser/) pode fazer aparecer a mesma pergunta.
Esse sim abrange todos os programas que o Infinitary inicia. Por isso, o Infinitary para um programa de um tripulante que abra a câmara ou o microfone e indica-o na Atividade da tarefa.
Age logo depois de o programa os abrir, não antes, e só numa conta de administrador.

Um cartão no seu telemóvel, um cartão num navegador web, um cartão anterior e um cartão partilhado como link não podem usar nem um nem outro.

## Partilhar um cartão {#sharing-a-card}

Escolha **Partilhar…** no menu **⋯** do cartão, ou prima ⇧⌘S (Ctrl+Shift+S no Linux e no Windows), para enviar o cartão como uma página web. Qualquer pessoa com o link pode lê-la, votar e deixar notas.
Um cartão partilhado mostra quantos votos e notas chegaram, mesmo antes do menu **⋯**.
Consulte [Partilhar um cartão como link](/pt-pt/share-a-card/).

## Cartões de merge {#merge-cards}

Quando uma alteração está pronta, o tripulante que a fez traz um cartão de merge.
Conta a história da alteração: porquê, o que mudou e o que foi verificado.

**Imagens de Antes e Depois.**
Cada ecrã em que a alteração mexe aparece como uma só imagem dividida por uma linha, com Antes à esquerda e Depois à direita.
Passe o ponteiro por cima dela, ou arraste-a para o lado com um dedo, e a linha acompanha; no teclado, movem-na as setas.
**Lado a lado**, por cima de uma imagem, mostra o Antes e o Depois desse ecrã um ao lado do outro.
Um ecrã novo mostra só o Depois.
Clique numa imagem para a ver maior e para [apontar para um lugar nela](#pointing-at-a-picture).
Na vista maior, as setas do teclado ou as que estão nos lados percorrem todas as imagens do cartão, por isso o Antes e o Depois de um ecrã ficam à distância de uma tecla.
Uma gravação de demonstração tem um botão para reproduzir.

**O desenho de risco.**
No canto superior direito do cartão, um pequeno desenho avalia a alteração em sete aspetos: Alcance, Comportamento, Desfazer, Provas, Sensibilidade, Novidade e Dependências.
Cada um é baixo, médio ou alto, e a forma cresce para os mais altos.
Pare o ponteiro num ponto para ler a razão do tripulante.
Não há uma pontuação global.
As suas diretrizes permanentes podem usar estas avaliações para definir o [Rigor](/pt-pt/tasks-and-crewmates/#rigor) de uma tarefa ou [quem faz o merge](/pt-pt/projects/).

**Ficheiros para guardar.**
Uma alteração pode trazer ficheiros para guardar, como um documento que edita ou uma imagem feita a partir dela.
Cada um tem uma linha com **Guardar**, e nada chega ao seu computador até premir esse botão.
Quando o texto do cartão precisa do espaço, dois ou mais ficheiros recolhem-se numa só linha que os indica, com **Mostrar tudo** e **Guardar tudo**.
Um PDF, uma gravação, uma imagem ou um som também tem **Ver**, que o abre no visualizador da própria app, por cima da janela. Mude de página ou amplie um PDF com as setas e + ou -, reproduza uma gravação com Espaço, guarde-o a partir dali e prima Esc para fechar.
Um ficheiro da alteração vem da versão proposta, e a linha diz quando um ficheiro foi feito a partir de uma versão anterior.

**O pull request de outra pessoa.**
Um cartão de merge sobre um pull request aberto por outra pessoa diz de quem é na linha de cima, como **Pull request de @octo-crew**.
Tudo o resto se lê como nos seus.
Se o autor o propôs com a revisão cuidadosa do Infinitary, a linha Revisão mostra o registo dele, que a app lê da descrição do pull request e não pode confirmar; a revisão da sua própria tripulação vem sempre primeiro.
Se foi o Infinitary dessa pessoa a escrever a história do pull request, ela também está no cartão, numa secção recolhida por baixo da da sua tripulação, com o título **A história contada por @octo-crew**.
As palavras são dessa pessoa e a app não as verificou; os pontos de risco e a revisão do cartão continuam a ser os da sua tripulação.
Quando o registo dessa pessoa já abrange a versão proposta, **Rever com cuidado** pergunta mais uma vez antes de iniciar outra revisão.

**Os botões.**
**Fazer merge do pull request** faz o merge, **Rever com cuidado** pede primeiro uma revisão independente, e **Descartar** pede confirmação antes de terminar a tarefa sem merge.
O seu trabalho fica guardado.
**Rever com cuidado** também aparece num projeto que faz merge por iniciativa própria sempre que um merge espera o seu clique, como quando uma das suas diretrizes lhe deixa esse merge ou quando o Infinitary não consegue saber o que as suas diretrizes dizem sobre ele.
Se depois for o próprio Infinitary a fazer o merge da alteração, os botões do cartão desaparecem.
Quando o alojamento do projeto ainda precisa da revisão de uma pessoa, o botão diz **Fazer merge quando houver aprovação**. O seu clique fica guardado, a tarefa espera pelos revisores que indica e o merge é feito assim que eles aprovarem. Se o GitHub permitir ao seu início de sessão fazer merge sem a revisão, o botão continua a dizer **Fazer merge do pull request**, a linha Aprovação diz que pode fazer merge sem ela, e o seu clique faz logo o merge.
Quando os merges de um projeto precisam de uma revisão, o pull request abre como rascunho e o botão diz **Enviar para revisão**. O seu clique marca-o como pronto para os revisores que o cartão indica, ou diz quem pode aprovar quando o alojamento não pede a ninguém, e o merge é feito depois da aprovação.
Consulte [A sua primeira tarefa](/pt-pt/your-first-task/) para saber o que cada botão faz enquanto as verificações estão em execução ou depois de falharem.

Se o pull request da tarefa já existir como rascunho, **Enviar só para revisão** marca-o como pronto sem aprovar o merge, mesmo quando as verificações ignoram rascunhos.
Mesmo depois de outro push, este pull request espera que clique no botão de merge na versão atual.
Uma resposta que indica um revisor pede a revisão a essa pessoa; não marca o rascunho como pronto.

## Criticar um plano {#critique-a-plan}

Um cartão de plano pronto para aprovar tem um botão **Criticar** à esquerda do botão principal.
Prima-o para que um revisor independente leia o plano antes de o aprovar. Lê o cartão, as suas palavras e o relatório do planeador, nunca a conversa do planeador, e vê se a direção e a forma do plano estão certas.
Nada é aprovado nem fechado.
O cartão sai logo da sua pilha e aparece o seguinte; a conversa dele e a Atividade dizem que a crítica começou, e a linha do planeador diz que modelo está a ler o plano.
O cartão volta quando a crítica tiver chegado e o planeador lhe tiver respondido, ou logo, se não tiver sido possível fazer a crítica. Pode na mesma abri-lo antes, a partir da linha ou do registo da tarefa, na pesquisa de comandos, num telemóvel, numa chamada ou pedindo ao imediato, e aprová-lo.
Uma linha Crítica no fim do cartão, mesmo por cima dos botões, diz em que ponto está a crítica e conta as constatações por gravidade. O planeador revê o mesmo cartão: altera o plano onde concorda, pergunta-lhe onde só a sua escolha resolve e reúne as constatações no cartão.
Depois de o plano mudar, o botão diz **Criticar novamente**.
Decidir automaticamente e deslizar nunca premem este botão.

**Criticar**, **Aconselhar** e **Rever com cuidado** têm, ao lado do texto, uma pequena seta que escolhe o modelo que faz a revisão.
**Automático**, a predefinição, deixa a app escolher como antes. Um nível ou um modelo que escolha aparece no botão, como **Criticar com Grok 5 Heavy**, e não inicia nada até premir o botão.
Volte a escolher **Automático**, ou prima Delete na seta, para limpar a escolha.

## Pedir conselho sobre as constatações de uma revisão {#get-advice-on-a-reviews-findings}

Quando uma revisão independente precisa da sua escolha, o cartão **Constatação da revisão** tem um botão **Aconselhar** à esquerda do botão principal.
Prima-o para que outro modelo pondere as constatações antes de responder. Lê a alteração, o cartão, as suas palavras e os relatórios, nunca a conversa do revisor nem a de quem fez a alteração. Para cada pergunta, diz se a constatação está correta, que opção escolheria e se falta uma melhor.
Nada é respondido nem fechado.
O cartão sai da sua pilha e volta quando o revisor tiver respondido ao conselho, ou logo, se não tiver sido possível obter o conselho; pode abri-lo antes das mesmas formas que um plano que está a ser criticado.
O revisor revê o mesmo cartão: muda a recomendação, acrescenta uma opção ou retira uma constatação onde concorda, e diz porquê onde não concorda.
O cartão começa então pelo que o conselheiro disse: se concorda, que opção escolhe e porquê, e o que o revisor mudou.
A escolha do conselheiro também aparece marcada nessa opção, e o que ele verificou fica recolhido.
Se a revisão já tiver fechado, o cartão mostra o conselho tal como foi dado.
Depois de o cartão mudar, o botão diz **Aconselhar novamente**.
Decidir automaticamente e deslizar nunca premem este botão.

## O que só pode ser feito por si {#things-only-you-can-do}

Por vezes, depois do merge, uma alteração precisa de algo que só pode ser feito por si, como atualizar uma app noutro computador.
Nesse caso, o cartão de merge indica-o a seguir ao relato da alteração, em “Depois do merge, tem de…”, com o que acontece se esperar.
Um plano também pode precisar de um passo assim, como uma compra ou um pedido em seu nome.
O cartão do plano indica-o em “Passos que só o capitão pode dar” e, depois de aprovar o plano, as partes que precisam do passo esperam por ele.
Um plano dividido em partes mostra “Quando começa cada parte e cada passo” como um gráfico, a seguir ao texto e às perguntas, com estes passos logo depois. Qualquer outro plano lista os passos a seguir ao texto e às perguntas, e cada um diz quando lhe pergunta, com o comando do passo em “O comando que executa”.
No gráfico, cada parte e cada passo é uma barra no ponto em que começa, como quando aprova o plano ou quando é feito o merge de uma parte anterior, com uma linha tracejada a partir de cada coisa por que espera.
Todas as barras têm o mesmo comprimento: a app sabe por que ordem as partes começam, não quanto tempo demora cada uma.
Uma legenda por baixo do gráfico explica cada marca que ele usa, e uma parte que entrega uma alteração tem na sua linha a caixa da revisão cuidadosa; uma parte que só procura uma resposta diz que não altera nada e não tem caixa.
Quando todas as partes e passos começam assim que aprova o plano, o cartão lista-os sem o gráfico, cada um com o seu início, a sua condição e a sua caixa da revisão cuidadosa.
O cartão de um passo só chega depois de a tripulação acabar o trabalho de que o passo precisa.
Cada passo que espera pelo trabalho da tripulação diz quando pode ser feito: quando for feito o merge desse trabalho, quando uma das tags do seu projeto o contiver ou quando chegar um evento externo, como a entrada em produção.
O cartão de merge indica essa espera por baixo do passo e, se disser ao seu imediato qual prefere, como a primeira versão estável, ele segue a sua palavra.
Um passo também pode esperar por uma versão publicada: o cartão volta quando uma das tags do seu projeto contiver esse trabalho e indica a tag.
Um plano pode dizê-lo no cartão, para um passo ou para uma parte que só deve começar quando uma versão publicada contiver o trabalho de que precisa, e o gráfico indica essa espera na linha respetiva.

A tripulação lista só o que não consegue fazer.
O trabalho que consegue fazer, como configurar alguma coisa num site depois de iniciar lá sessão, começa como tarefa a seguir ao merge, e o trabalho que outra tarefa já faz fica para essa tarefa.
A proposta e o cartão do próprio passo explicam porque é que a tripulação não pode dar o passo por si.
Depois de fazer merge da alteração ou de aprovar o plano, cada um destes passos volta num cartão próprio.
Faça o que diz e depois prima o botão para confirmar.
Se não resultou, cole no campo o que viu e escolha **Falhou**, e o seu imediato trata da correção.
Um passo feito num site também pode oferecer **Fazer no navegador da tripulação**: o seu imediato inicia uma tarefa que dá o passo no navegador da tripulação, e lá só tem de iniciar sessão, escrever um código, pagar ou escolher.
Num passo assim, é esse o botão principal, e o botão do próprio passo fica ao lado, para quando já o tiver dado.
**Agora não** deixa-o em À sua espera, em Tarefas, onde a linha diz o que traz o cartão de volta, ou que nada está definido para o trazer; **Mostrar o cartão**, na tarefa, volta a mostrá-lo.
Quando adia um passo até que algo aconteça, como a publicação de uma versão, o seu imediato regista essa espera e é nessa altura que o mesmo cartão volta.
**Recusar** diz que não o vai fazer: o cartão fecha, o passo é abandonado e o seu imediato fica a saber do seu não, com o que tiver escrito.

Um passo que precisa de um administrador, como reconstruir o sistema de um Mac, mostra o comando exato por inteiro, com **Copiar**.
Na janela do Infinitary num computador que o passo indica, **Executar no Terminal** abre o comando no seu próprio terminal nesse computador.
O terminal volta a mostrar o comando e só o executa quando prime Return; fechar a janela não executa nada.
O resultado volta à conversa do cartão com o final do que o comando escreveu, e um passo que fica feito quando o comando é bem-sucedido conclui-se automaticamente.
Quando o passo indica o computador Mac ou Linux do seu imediato, também pode escolher **Executar por SSH** numa janela noutro computador.
Confirme o computador, a conta e o comando, escreva a palavra-passe de administrador se for precisa e escolha **Executar comando**.
Só o sudo recebe essa palavra-passe; não a recebem nem o comando nem o seu imediato.
O cartão fica a saber se o comando foi bem-sucedido, mas não o que ele escreveu.
Precisa de uma chave SSH que lhe permita iniciar sessão a partir do computador que está a usar e do Acesso remoto no Mac ou de um servidor SSH no Linux.
Se o computador de destino for Windows, no telemóvel ou sem SSH, use **Copiar** e execute o comando à mão.
Se já executou o comando, escolha **Já o executei** no cartão, em qualquer janela ou no telemóvel, e o passo fica concluído com a sua palavra.
Quando um tripulante precisa de um passo assim antes de haver alguma aprovação, como um relatório do disco que só um administrador pode obter, o cartão do próprio passo aparece logo, e o cartão do tripulante diz que ele já está à vista.

## Cartões anteriores {#past-cards}

Um cartão a que respondeu fica guardado.
Abra a tarefa dele e escolha o separador **Cartões** para o voltar a ler, com o que escolheu.
Se o cartão trazia ficheiros, eles voltam a aparecer por baixo, da versão mais recente do cartão, com **Guardar** (ou **Abrir** depois de guardados) e, quando se recolhem, **Guardar tudo**. Nada é copiado até premir esses botões.
Aí, um PDF, uma gravação, uma imagem ou um som também tem **Ver**.
[A conversa inteira](/pt-pt/the-first-mate/#the-whole-conversation) também lista os cartões a que respondeu, na vista **Cartões**.
