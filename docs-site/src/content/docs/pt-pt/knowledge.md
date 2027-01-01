---
title: Conhecimento
description: As diretrizes permanentes que o seu imediato guarda, o que lhe conta sobre si e as fontes que pede à sua tripulação para guardar, e como ler, mudar ou apagar tudo isso.
---

O Conhecimento é o que o seu imediato e a sua tripulação guardam para que o trabalho futuro o possa usar.
Contém três tipos de coisas:

- Diretrizes permanentes: como quer que o seu trabalho seja feito daqui em diante, por exemplo quem faz merge ou que modelos um projeto usa.
- Contexto pessoal: o que conta ao seu imediato sobre si.
- Fontes guardadas: artigos e páginas que pediu à sua tripulação para guardar, com o que dizem.

<img class="picture-dark" src="/pictures/knowledge-dark.webp" alt="O cartão Conhecimento no separador Diretrizes: quatro diretrizes nas suas próprias palavras, uma para Em todo o lado, uma só para o seu imediato e uma para cada um dos projetos harbor e website, com a diretriz de lançamento do Harbor selecionada." width="1047" height="589" />
<img class="picture-light" src="/pictures/knowledge-light.webp" alt="O cartão Conhecimento no separador Diretrizes: quatro diretrizes nas suas próprias palavras, uma para Em todo o lado, uma só para o seu imediato e uma para cada um dos projetos harbor e website, com a diretriz de lançamento do Harbor selecionada." width="1047" height="589" />

## Dar uma diretriz permanente {#give-a-standing-direction}

Diga ao seu imediato, nas suas próprias palavras, como quer que algo seja feito daqui em diante.
Por exemplo, “a partir de agora, pergunte-me antes de fazer merge de qualquer coisa no website” ou “use o Claude em todas as tarefas do projeto docs”.
O seu imediato decide quando as suas palavras são para durar, e guarda-as como uma diretriz.
Um cartão mostra-lhe então as palavras exatas dela e pergunta se a regra é o seu sim.
Também pode guardar uma a partir de uma escolha que faça num cartão, quando essa escolha deva valer para trabalho futuro.
Quando corrige a sua tripulação numa resposta, o seu imediato pode propor, num cartão com o título **Guardar isto para trabalhos futuros?**, guardar a sua correção onde ela se aplica: num projeto, em todo o lado ou só para o seu imediato.
O cartão pergunta pelo lugar que o seu imediato propõe, como **Guardar para Harbor**, e pode oferecer mais um, como **Guardar em todo o lado**; a regra fica guardada onde disser o botão que premir.
O cartão diz também que a regra é uma diretriz permanente que a app guarda, e não parte dos documentos do próprio projeto, e quem a segue.
Quando uma tarefa está a escrever a mesma regra nesses documentos, o cartão indica essa tarefa e diz se a diretriz se mantém ou é desativada depois do merge.
Escolha **Só desta vez** para não guardar nada. Também pode responder no cartão para mudar primeiro as palavras ou o lugar, ou para pôr antes a regra nos documentos do próprio projeto.
Quando a sua correção muda uma diretriz que já tem, o cartão mostra o texto atual ao lado do proposto: as palavras que retira aparecem riscadas e as que acrescenta aparecem realçadas.

Quando quer que uma regra seja já seguida enquanto uma tarefa a integra na app, o seu imediato pode guardá-la até esse trabalho ser entregue. Isso acontece quando a tarefa faz merge ou, se a alteração lhe chega numa nova versão da app, quando uma versão a incluir.
A app desativa então a diretriz e di-lo na tarefa.
Se o trabalho for fechado sem ser entregue, a diretriz mantém-se, e o seu imediato pergunta se a quer manter.

Uma diretriz destina-se a uma destas opções, que diz quem a lê:

- **Em todo o lado**: lê-a o seu imediato, tal como todos os tripulantes em todos os projetos, incluindo os que adicionar mais tarde.
- **Só o imediato**: lê-a o seu imediato, e nenhum tripulante.
- Um projeto: lê-a o seu imediato, tal como todos os tripulantes nas tarefas desse projeto.

Para alargar uma diretriz que guardou antes, peça ao seu imediato nas suas próprias palavras, como “guarde essa regra em todo o lado”.
Ele muda a diretriz de lugar e mantém o histórico.

Uma regra sobre como se escreve, testa ou regista em commits o código de um projeto não é guardada como diretriz.
O seu imediato pede a um tripulante que a escreva nos documentos do próprio projeto, para que fique junto do código.

## Quem segue uma diretriz {#who-follows-a-direction}

- O seu imediato lê todas as diretrizes ativas, sempre que trabalha.
- Um tripulante lê as diretrizes **Em todo o lado** e as do projeto da sua tarefa.
- Uma diretriz **Só o imediato** fica com o seu imediato, e nenhum tripulante a lê.

Uma diretriz nas suas próprias palavras tem a marca **Instrução**, e a sua tripulação segue-a como uma instrução sua.
Uma diretriz guardada a partir de qualquer outra origem tem a marca **Conselho**, que a sua tripulação pondera.
Nenhuma diretriz permite mais do que dizem as suas próprias palavras.
Uma diretriz só permite algo, como um passo que dispensa perguntas, depois de clicar num cartão que mostra as palavras exatas dela e a quem se destina.
Até lá, orienta a sua tripulação, mas não permite nada por si só.
O seu imediato também pode deixar uma tarefa avançar sem lhe perguntar, até onde chegar uma diretriz que tenha confirmado para o projeto dela ou para **Em todo o lado**. Assim que mudar, puser em pausa ou desativar essa diretriz, a tarefa volta a perguntar-lhe.
Depois de uma atualização a partir de uma versão que não pedia esse clique, um cartão lista, uma única vez, as diretrizes que ainda precisam dele, e as que assinalar contam.

## Ver, mudar ou desativar uma diretriz {#see-change-or-retire-a-direction}

O painel **Conhecimento** fica por baixo de **Tarefas**, do lado direito da janela, assim que houver algo no Conhecimento.
Lista até quatro das suas diretrizes, a começar pelas mais recentes.
Ao lado de cada uma, indica a quem se destina a diretriz, como o nome de um projeto ou **Só o imediato**.
Uma diretriz **Em todo o lado** não tem nenhum nome ao lado, porque todos a leem.
Clique numa diretriz para a ler, ou no link que as conta, como **Todas as diretrizes (6)**, para as ver todas.

Um cartão que refere uma diretriz mostra o ID dela, como `d:release-review`, como um link: pare o ponteiro nele, ou chegue a ele pelo teclado, para ler a diretriz, ou clique nele para a abrir em Conhecimento.
No seu iPhone, iPad ou telemóvel Android, toque no ID para ler a diretriz e depois prima **Abrir em Conhecimento** para a abrir em **Início**.

Para mudar ou desativar uma diretriz, diga-o ao seu imediato, como “deixe de me perguntar antes de fazer merge no website”.
Quando tiver confirmado essa diretriz, um cartão mostra as palavras antigas e as novas, e as antigas continuam em vigor até clicar.
Também pode pedir ao seu imediato que a ponha em pausa: a partir daí não permite nada, e só o seu clique a retoma.
O Conhecimento não tem nenhum botão que mude uma diretriz diretamente.
Quando o seu imediato percebe que uma diretriz pode já não se aplicar, pode propor desativá-la num cartão, e a escolha é sua.
Quando deu a mesma diretriz para vários projetos, ele propõe uma vez, num cartão, guardá-la antes como uma única diretriz **Em todo o lado**.

Uma diretriz desativada deixa de orientar o seu imediato e a sua tripulação.
O texto anterior fica no histórico.

## Falar de si ao seu imediato {#tell-your-first-mate-about-yourself}

Conte ao seu imediato algo sobre si que o trabalho futuro deva ter em conta, como “estou a começar a programar” ou “vivo em Lisboa”.
Ele guarda as suas palavras como contexto pessoal.
Um tripulante também guarda contexto pessoal, mas só a partir das suas próprias palavras, nunca de um palpite.

O seu imediato e a sua tripulação não leem sempre tudo o que guardou.
Consultam o contexto pessoal e as fontes guardadas quando o trabalho pode depender da sua situação ou de algo que guardou.
Com as diretrizes é diferente: são lidas sempre.

## Guardar uma fonte {#save-a-source}

Peça ao seu imediato para guardar uma página que queira conservar, como “guarde este artigo para mais tarde”, com o link.
Um tripulante lê a página e guarda o link, o título, o autor e a data de publicação, quando a página os indica, e um pequeno excerto.
Também regista as ideias que a página refere e o que ela diz sobre elas, cada uma associada a essa fonte.
A página em si não é copiada.

Perguntar o que diz uma página não guarda nada; só pedir para a guardar é que o faz.
Guardar uma fonte não quer dizer que concorde com ela.

## Conceitos e constatações {#concepts-and-findings}

O conhecimento guardado é feito de dois tipos de entrada:

- Um conceito dá nome a uma ideia, com os outros nomes que as pessoas usam para ela.
- Uma constatação diz algo sobre um ou mais conceitos, com as fontes que a sustentam.
  Tem a marca **Observada** quando alguém o viu, ou **Deduzida** quando alguém lá chegou por raciocínio.

Uma constatação é uma prova a ponderar, nunca uma instrução ou uma autorização.
A sua tripulação lê uma constatação e as respetivas fontes antes de se basear nela.

Cada constatação mostra em que ponto está:

- **Ainda por verificar**: ninguém a verificou.
- **Verificada**: apoia-a uma verificação que cita provas.
- **Provas divergentes**: uma verificação ou outra constatação contradi-la.
- **Precisa de nova verificação**: uma fonte que cita mudou, ou desapareceu, desde que foi guardada.
- **Substituída**: uma constatação mais recente toma o lugar dela.
- **Desativada**: já não conta.

Uma fonte que mudou não torna uma constatação errada; faz com que valha a pena verificá-la outra vez.

## Abrir o Conhecimento {#open-knowledge}

Prima **Abrir Conhecimento** no cabeçalho do painel **Conhecimento**, ou procure **Abrir Conhecimento** na pesquisa de comandos.
O Conhecimento abre num cartão próprio, com quatro separadores:

- **Diretrizes**: todas as diretrizes.
  **Projeto** limita a lista a um âmbito, como **Em todo o lado**, **Só o imediato** ou um projeto.
  **Todos os projetos** volta a mostrá-las todas.
- **Grafo**: os seus conceitos, desenhados em três dimensões.
  Uma seta contínua é uma afirmação que uma constatação faz de uma ideia para outra, e uma linha tracejada junta duas ideias que vale a pena ler em conjunto.
  Arraste para o girar, ou use as setas do teclado para escolher um conceito e Enter para o ler.
  Os botões no canto giram o grafo, ampliam-no ou reduzem-no e repõem a vista.
- **Conceitos**: todos os conceitos por nome, com o número de constatações de cada um.
- **Constatações**: todas as constatações, a começar pelas mais recentes.
  **Mostrar** limita a lista a **Precisa de nova verificação** ou **Provas divergentes**.

**Procurar** pesquisa no separador em que está.
Escolha qualquer item para o ler ao lado da lista, em **Visão geral**, **Provas**, **Histórico** e **Usado em**.
Uma diretriz mostra **Visão geral** e **Histórico**, que guarda cada texto anterior.
Em **O seu sim**, uma diretriz indica se confirmou o texto atual dela, e **Histórico** diz o mesmo de cada texto anterior.
Em **Onde o disse**, uma diretriz indica se o seu texto atual foi ouvido de si, e onde, e **Histórico** diz o mesmo de cada texto anterior.
Quando se trata do cartão em que a confirmou, só **O seu sim** o indica.

**Perguntar sobre isto**, por baixo de cada secção, começa a sua próxima mensagem ao seu imediato com uma pergunta sobre o que está a ler.
Nada é enviado até a enviar.
Ler o Conhecimento não altera nada nele.

Quando uma resposta num cartão se baseia numa constatação, pode indicá-la pelo nome, e esse nome abre-a no Conhecimento.
O cartão de uma tarefa lista, em **Conhecimento usado**, o conhecimento em que o trabalho se baseou.

## Onde fica guardado {#where-it-is-kept}

O Conhecimento fica guardado no computador onde o seu imediato está.
Os seus outros computadores mostram o Conhecimento desse computador, e um tripulante que trabalhe noutro computador lê-o a partir daí, sem guardar uma cópia.
Quando o seu imediato ou um tripulante lê algo no Conhecimento, isso vai para o seu fornecedor de IA com o resto dessa conversa, como qualquer outra coisa que leiam.
Consulte [O que sai do seu computador](/pt-pt/what-leaves-your-computer/).

Fechar uma tarefa mantém tudo o que ela registou.
Para remover tudo o que está no Conhecimento, incluindo as diretrizes, use **Eliminar dados das tarefas** em [Definições → Geral](/pt-pt/settings/#general).
Isso também remove todas as tarefas.
