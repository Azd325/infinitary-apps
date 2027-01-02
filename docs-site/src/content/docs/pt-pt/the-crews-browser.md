---
title: O navegador da tripulação
description: Um tripulante pode abrir sites num navegador só seu para a tarefa. Acompanhe-o, assuma o controlo quando uma página precisar de si e decida que inícios de sessão seus podem usar as próximas tarefas.
---

Um tripulante pode ter um navegador só seu para a tarefa.
Abre sites e páginas servidas pelo seu projeto, lê-os, clica e escreve neles, e tira imagens deles para o registo da tarefa.
Pode vê-lo a trabalhar, assumir o controlo quando uma página precisa de uma pessoa e devolvê-lo depois.
Uma compra, uma reserva ou qualquer outra coisa que o comprometa cabe-lhe sempre a si.

Se a sua organização desativar os navegadores das tarefas no computador principal ou no computador que executa a tarefa, a tarefa não tem o separador Navegador. Um navegador de tarefa que esteja aberto fecha-se. Os links e inícios de sessão que abrir continuam a usar o seu navegador predefinido. Pode, ainda assim, remover nas Definições os inícios de sessão guardados em sites e os sites privados.

Se o computador de trabalho estiver desligado do computador principal quando este desativar os navegadores das tarefas, continua a aplicar a última política que recebeu até voltar a ligar-se.

<img class="picture-dark" src="/pictures/browser-dark.webp" alt="O cartão de uma tarefa no separador Navegador enquanto tem o controlo: Devolver o controlo está no início da barra de endereço, por cima da página de um clube inventado, a linha por baixo diz que o tripulante não consegue ver a página, e o cartão de decisão do tripulante, ao lado, pede-lhe que inicie sessão na página do clube." width="1272" height="636" />
<img class="picture-light" src="/pictures/browser-light.webp" alt="O cartão de uma tarefa no separador Navegador enquanto tem o controlo: Devolver o controlo está no início da barra de endereço, por cima da página de um clube inventado, a linha por baixo diz que o tripulante não consegue ver a página, e o cartão de decisão do tripulante, ao lado, pede-lhe que inicie sessão na página do clube." width="1272" height="636" />

## O navegador próprio de uma tarefa {#a-tasks-own-browser}

O navegador é executado no computador onde a tarefa é executada e pertence só a essa tarefa.
Começa vazio e sem sessão iniciada em nada, separado do seu próprio navegador, por isso não usa os inícios de sessão, o histórico nem as palavras-passe guardadas deste.
Só quando ativa [O seu próprio Chrome](#your-own-chrome) é que as tarefas nesse computador abrem sites no Chrome que usa, com as suas sessões iniciadas.
Quando o Google Chrome ou o Microsoft Edge está instalado nesse computador, o navegador da tarefa usa-o, separado da mesma forma; caso contrário, usa o do próprio Infinitary.
A Google recusa inícios de sessão num navegador integrado numa app, por isso iniciar sessão com o Google no navegador de uma tarefa exige o Google Chrome nesse computador; sem ele, a linha por baixo do campo de endereço di-lo.
Num computador que a sua organização gere, o administrador pode exigir o Chrome ou o Edge. Nesse caso, cada navegador começa com um perfil novo, sob a política de navegador da organização. Se nenhum dos dois puder ser usado, o navegador não abre, e o tripulante e o separador Navegador dizem porquê.
A janela dele fica minimizada, e as imagens que o tripulante tira da página nunca a trazem para o seu ecrã.
Pode aparecer por um instante quando um site abre uma segunda página; no Linux, o Chrome e o Edge são executados sem janela, por isso nada aparece.
Nada do que uma página peça se abre automaticamente no seu próprio navegador ou noutra app.
Um início de sessão que tente chegar a uma app do seu computador, como um autenticador, é recusado enquanto é o tripulante a controlar.
Enquanto tem o controlo, a linha por cima da página pergunta-lhe primeiro, ou diz que a página tentou abrir outra app.

O navegador de um tripulante pode abrir:

- sites públicos, por https;
- páginas no mesmo computador, como um projeto que o tripulante executa ali;
- um site da rede do seu escritório, da sua casa ou da sua VPN, depois de o incluir em [Sites privados](#private-sites).

Enquanto é o tripulante a controlar, o navegador diz que não a uma página que peça a sua câmara, o microfone, a área de transferência ou notificações.
A um site que peça uma chave de acesso, diz que não há nenhuma, para que ofereça outra forma, como uma palavra-passe ou um código.
No Linux, isto também se aplica enquanto tem o controlo, por isso um site em que inicia sessão com uma chave de segurança precisa ali da sua outra forma.
Quando uma página precisa de um início de sessão, de um código ou de um pagamento, o tripulante pede-lho ([abaixo](#when-a-page-needs-you)).

O navegador termina quando o tripulante o fecha, quando prime **Parar o navegador**, quando a tarefa se fecha, depois de 30 minutos sem uso e sem ninguém a ver, ou quando o Infinitary é encerrado.
Cada computador executa ao mesmo tempo tantos navegadores de tarefas quantos a memória permite: um por cada 4 GB, no máximo um por processador, e nunca mais de 16.
Um computador de 16 GB executa quatro, e um de 8 GB executa dois.

## Como encontra páginas {#how-it-finds-pages}

Um tripulante encontra páginas na web com uma ferramenta de pesquisa, e não com o navegador. Assim, as pesquisas dele nunca abrem uma janela do navegador, e não fica preso na verificação com que um motor de pesquisa confirma se é uma pessoa.
Pesquisa com as fontes que permite em **Pesquisa na web**, em Definições → **Inteligência**: a pesquisa do seu próprio plano, quando essa fonte é permitida, ou então a primeira fonte permitida da lista ([Pesquisa na web](/pt-pt/subscriptions-and-quota/#web-search)).
Os tripulantes no Antigravity pesquisam com a sua própria ferramenta de pesquisa.
Só abrem o navegador para usar uma página, por exemplo para iniciar sessão, clicar ou preencher um formulário.
Com todas as fontes desativadas, um tripulante não tem ferramenta de pesquisa: continua a pesquisar no navegador, e tenta outro motor de pesquisa quando um lhe pergunta se é uma pessoa.
Quando nenhum motor de pesquisa responde, abre endereços que já conhece e diz no relatório o que não conseguiu encontrar.
Sempre que pode, um tripulante lê sem o navegador uma página que encontrou.
Quando uma página de que a tarefa precisa pergunta se é uma pessoa, o tripulante pede-lhe ajuda ([abaixo](#when-a-page-needs-you)).

## Vê-lo a trabalhar {#watch-it-work}

Abra o cartão da tarefa e escolha o separador **Navegador**, que mostra **Navegador** e o título da página.
A partir de um cartão sobre a tarefa, **Mostrar Navegador**, na pesquisa de comandos, também o abre.
O cartão de um tripulante também pode trazer um botão, como “Experimentar” ou “Ver reserva”, que abre o navegador ao lado desse cartão.

A linha por cima da página tem **Voltar**, **Avançar** e **Recarregar**, o campo de endereço, **Apontar para** e **Mais**.
O campo de endereço começa com **Assumir o controlo**, cujo ponto diz quem está a controlar, e mostra depois o endereço da página e o que o tripulante acabou de fazer.
Enquanto está a ver, a página é uma imagem do que o tripulante vê, e os seus cliques não chegam a ela.
**Mais** contém **Ajustar** ou **Tamanho real**, **Parar o navegador**, **Copiar o endereço da página** e **Comunicar um problema**, que começa uma mensagem ao seu imediato para acabar de escrever.

Por baixo da página, uma linha recolhida, Tripulante, mostra as palavras mais recentes do tripulante.
Abra-a para ler a conversa do tripulante ao lado da página e escrever-lhe.
Ocultar ou Escape fecha a vista, e o navegador continua em execução.

Um navegador parado diz porque parou.
**Abrir novamente** inicia um navegador novo na página em que estava, com sessão iniciada só nos sites que esta tarefa ainda pode usar; não é oferecido depois de a tarefa se fechar.

## Assumir o controlo {#take-control}

1. Prima **Assumir o controlo** na linha por cima da página.
   O tripulante termina primeiro a ação em curso, e a linha diz “a terminar a ação atual do tripulante…”.
2. A linha fica violeta, o botão passa a dizer **Devolver o controlo**, e a linha por baixo diz que o tripulante não consegue ver esta página.
   Os seus cliques, o deslocamento, o que escreve e o que cola chegam agora à página.
3. Prima **Devolver o controlo** para o devolver.
   Antes de o premir, a vista lembra-lhe: “Devolver o controlo permite que o tripulante leia e use este navegador, incluindo páginas com sessão iniciada.”

Nada mais muda o controlo de mãos: nem um clique na página, um início de sessão, um redirecionamento, Ocultar, o fecho de um cartão ou um temporizador.
**Assumir ou devolver o controlo do navegador**, na pesquisa de comandos, faz o mesmo para o navegador que está no ecrã.

Enquanto tem o controlo:

- nada do que faz na página é registado, e o tripulante nunca fica a saber o que a página disse enquanto teve o controlo, exceto o nome de um site que tentou abrir outra app;
- pode escrever ou colar um endereço web no campo de endereço, a que chega com um clique ou com ⌥⌘L (Ctrl+Alt+L no Linux e no Windows), e premir Enter para o abrir; nada regista o que lá escreve, por isso um link de início de sessão do seu e-mail nunca precisa de passar por um cartão;
- um site que não responde por https, ou um link que leva a http simples, oferece **Abrir por http** na linha por baixo do campo de endereço; o seu clique abre esse site por http até devolver o controlo, o campo diz **Não seguro** enquanto lá está, e o tripulante continua a abrir sites só por https;
- uma página que pede a sua câmara, o microfone, a área de transferência ou notificações pergunta-lhe numa linha por cima da página, com **Permitir uma vez** e **Agora não**, e Devolver o controlo retira o que permitiu;
- um início de sessão que tenta chegar a uma app desse computador, como um autenticador, pergunta-lhe na mesma linha, com **Permitir uma vez** e **Agora não**. Se a app está à escuta numa porta, comece o início de sessão outra vez depois de a permitir. Se é o link próprio de um autenticador, como o do Okta Verify ou do Microsoft Authenticator, Permitir uma vez abre a app nesse computador, onde ela lhe pode pedir confirmação. Um link que execute um comando, pesquise o computador ou abra uma partilha de rede, e qualquer link de app num computador que executa trabalho para outro, só recebe uma linha a dizer que a página tentou abrir outra app. Devolver o controlo retira a porta que permitiu;
- uma página que pede um ficheiro abre-lhe o seletor de ficheiros do próprio Infinitary.
  Para uma página no computador do seu imediato, escolha o ficheiro no computador que está a usar.

Depois de devolver o controlo, o tripulante volta a olhar para a página.
Não lê o que escreveu nos campos da página: aparecem como preenchidos, com as palavras ocultas.
Só tira uma imagem da página se indicar um motivo, que fica na Atividade da tarefa. Nunca a tira de uma página que contenha o que escreveu ou que mostre uma chave, como uma nova chave de API ou códigos de recuperação.

Se a página mostrar uma chave ou um código novos, marque **Ocultar esta página do tripulante** na linha por baixo do endereço antes de premir **Devolver o controlo**.
O tripulante não lê então nada dessa página até a recarregar, mesmo que abra outra página e volte.
A caixa começa desmarcada de cada vez que assume o controlo.

## Apontar para um sítio da página {#point-at-a-place-on-the-page}

Para falar ao tripulante de um sítio da página, aponte para ele.

1. Prima **Apontar para** na linha por cima da página, ou ⇧⌘A (Ctrl+Shift+A no Linux e no Windows).
   A página fica parada, e nada do que faz chega a ela.
2. Prima um ponto, arraste uma caixa ou escolha **Linha à mão livre** e desenhe uma linha.
   Com o teclado, percorra os elementos da página com as setas e prima Enter.
3. Escreva um comentário, ou deixe-o vazio, e prima **Pôr na fila**.
   A nota mostra a imagem exata que será enviada.

Escape sai de **Apontar para** sem deixar uma nota.

Com um cartão ao lado da página, a nota espera junto das notas desse cartão e segue com a sua resposta.
Sem nenhum cartão ali, espera por cima da caixa de mensagem do Tripulante, ao lado da página, e segue com a sua próxima mensagem ao tripulante.
Nada chega ao tripulante antes de enviar.
O tripulante recebe então a imagem com as suas marcas, o endereço e o título da página, e o nome do que marcou.

**Apontar para** funciona enquanto está a ver e enquanto tem o controlo.
Enquanto tem o controlo, a nota diz “Ao enviar, o tripulante vê esta imagem da página.”

## Quando uma página precisa de si {#when-a-page-needs-you}

Um tripulante que precise de uma pessoa na página, para um início de sessão, um código ou um pagamento, pede-lho num cartão de decisão.
O cartão indica o site e o motivo, com um botão para a sua parte, como “Abrir o navegador e iniciar sessão”, ao lado de outro, como “Deixar à espera”.
Entretanto, o navegador espera por si, e a linha Navegador da tarefa diz “em pausa, à espera da sua ajuda”.

Prima o botão do cartão, e a página abre-se sob o seu controlo, com o cartão ao lado.
O cartão mantém à vista as instruções e os valores a copiar, e o campo dele permite-lhe escrever ao tripulante enquanto trabalha.
Quando terminar, prima **Devolver o controlo**.
O cartão desaparece, o tripulante continua, e as palavras que tenham ficado no campo do cartão seguem com a devolução.

## Sites com sessão iniciada {#signed-in-sites}

Quando um tripulante lhe pede que inicie sessão ou crie uma conta, a sessão que inicia fica no perfil de navegador próprio desse computador.
Abrange o site inteiro, por isso uma sessão iniciada na página de início de sessão separada de example.com também serve para as outras páginas do site, como developer.example.com.
Numa página local, como localhost:5173, uma sessão guardada só funciona na porta exata para a qual a guardou, por isso uma app local que mude de porta precisa que inicie sessão novamente.
Quando prime **Devolver o controlo**, uma pergunta por cima da página quer saber o que podem fazer as próximas tarefas, como “O seu início de sessão em example.com fica neste computador. Próximas tarefas:”:

- **Usar sem perguntar** vem primeiro e já está escolhido para um site novo.
  Uma próxima tarefa abre o site com sessão iniciada, sem cartão, e a Atividade dela di-lo de cada vez.
  Nunca abrange um pagamento ou um envio final.
- Com **Perguntar-me sempre**, uma próxima tarefa que precise do site pergunta no seu cartão, que acrescenta **Usar o meu início de sessão em example.com** ao lado de **Iniciar sessão eu mesmo**.
  Um clique deixa o navegador dessa tarefa usar o site com sessão iniciada, sem que escreva nada.

Uma regra aplica-se às tarefas de todos os projetos nesse computador.
Um navegador que usa um site com sessão iniciada só abre assim esse site e as páginas de início de sessão por que passou; qualquer outro site abre sem sessão iniciada.
Uma tarefa mantém os sites com sessão iniciada que pode usar quando o navegador dela termina sozinho ou a app reinicia, até premir **Parar o navegador** ou a tarefa se fechar.
Quando inicia sessão por qualquer outro motivo, como depois de premir **Assumir o controlo** por iniciativa sua, a sessão costuma durar só até esse navegador parar.
A linha por baixo da página diz qual é o caso, como “temporário mantém as sessões que iniciou até parar”.

Cada computador mantém os seus próprios inícios de sessão, e nenhum é copiado para outro computador ou para um ficheiro.
Ficam no perfil de navegador desse computador, e não em armazenamento protegido, por isso são tão seguros como o início de sessão e o disco desse computador.

Em todos os computadores, incluindo um que controla o seu imediato a partir de outro sítio, a lista está em Definições → **Segredos**, em **Sites com sessão iniciada**, com os sites de cada computador sob o nome dele.
Num computador que não guarda segredos protegidos, Segredos contém apenas esta lista.
Cada site mostra quando iniciou sessão, a sua regra **Próximas tarefas** e **Remover**, que termina de imediato a sessão nesse computador.
**Remover tudo** termina a sessão desse computador em todos os sites, incluindo inícios de sessão que nunca entraram na lista.

De vez em quando, os próprios sites terminam as sessões, e o tripulante volta então a pedir-lhe que a inicie.
Se um início de sessão guardado não funcionou na página, o cartão seguinte apresenta primeiro **Iniciar sessão eu mesmo** e mantém **Usar o meu início de sessão (não funcionou da última vez)** como segunda opção.

## Sites privados {#private-sites}

Um site da rede do seu escritório, da sua casa ou da sua VPN só é alcançado depois de o incluir na lista.
Quando um tripulante precisa de um, o seu imediato pergunta-lhe num cartão, como “Permitir que os navegadores das tarefas cheguem a wiki.corp.example?”.
Prima **Permitir** para o adicionar, ou **Agora não**; o seu imediato nunca adiciona um por iniciativa própria.

A lista está em **Sites privados**, em Definições → **Integrações**, e aplica-se em todos os seus computadores.

- Prima **Site**, escreva um nome como `wiki.corp.example` e prima **Adicionar**.
- Um sufixo como `.corp.example.com` abrange todos os nomes abaixo dele.
- Uma entrada é um nome, nunca um endereço numérico.
- **Remover** tira um site da lista, e os navegadores das tarefas deixam de imediato de o alcançar.

Um site da lista abre por https ou http, a partir de qualquer página, como num navegador normal.
Nunca chega a um programa que só esteja à escuta dentro do próprio computador.
Um link para um site da lista, num cartão ou na conversa dele, também abre no seu navegador predefinido, por https ou http ([Links num cartão](/pt-pt/cards-and-decisions/#links-in-a-card)).

## O seu próprio Chrome {#your-own-chrome}

As tarefas podem abrir sites no Google Chrome que já usa, com as suas sessões iniciadas, em vez de num navegador só delas.
Cada computador tem o seu interruptor, desativado até o ativar, em **O seu próprio Chrome**, em Definições → **Integrações**.
O interruptor fica disponível assim que a extensão do Infinitary estiver na Chrome Web Store; até lá, a caixa diz que ainda não está disponível.

1. Ative **Usar o meu próprio Chrome para tarefas** e leia o que isso alcança e o que o Infinitary não garante.
2. Prima **Adicionar ao Chrome** e adicione a extensão na página que abre no seu Chrome.

As tarefas nesse computador passam então a abrir os sites públicos no seu Chrome, sem um cartão para cada site.
Uma tarefa pode usar todos os sites em que tem sessão iniciada ali, mas só em separadores que ela própria abre: nunca os seus outros separadores nem as suas palavras-passe guardadas.
É a regra do próprio Infinitary que a limita a esses separadores; o Chrome não o faz.
No Windows e no Linux, outros programas que execute lá, incluindo os comandos da tripulação, podem ler a chave com que o Infinitary chega ao seu Chrome, e também poderiam chegar a ele; num Mac, o Porta-chaves pergunta-lhe primeiro.
Enquanto uma tarefa trabalha lá, todas as janelas do Chrome mostram uma barra a dizer que o Infinitary começou a depurar o navegador, e as páginas ficam no seu histórico do Chrome.
As páginas servidas por um projeto, os seus sites privados e os sites sem https ficam no navegador do próprio Infinitary.
Quando o Chrome está fechado, as tarefas também usam o navegador do próprio Infinitary.
O Infinitary nunca inicia o seu Chrome por iniciativa própria; um cartão que lhe peça para iniciar sessão oferece **Abrir o Chrome**.

A mesma caixa reúne as suas escolhas:

- **Usar em** escolhe os projetos cujas tarefas usam o seu Chrome.
- **Onde abrem os separadores da tarefa** coloca-os num grupo de separadores na sua janela ou numa janela própria.
- **Sites que perguntam primeiro** lista os sites que uma tarefa só abre no seu Chrome depois de o permitir no cartão dessa tarefa.
- **Perfis do Chrome** serve para quem tem mais de um perfil do Chrome: adicione a extensão em cada um e ative o que as tarefas usam.

Cada uma destas ações termina de imediato a utilização do seu Chrome por uma tarefa:

- premir Cancelar na barra do Chrome;
- fechar o separador da tarefa ou o grupo de separadores dela;
- premir **Parar o navegador** no separador **Navegador** da tarefa;
- desativar o interruptor;
- remover a extensão do Chrome.

Os separadores ainda abertos continuam a ser seus, e a tarefa continua no navegador do próprio Infinitary até voltar a permitir o seu Chrome no cartão dela.
**Assumir o controlo** larga o separador, por isso o Infinitary não vê nem regista o que faz lá até premir **Devolver o controlo**.

## As compras e as reservas cabem-lhe a si {#purchases-and-bookings-are-yours}

Uma compra, uma reserva ou qualquer outro envio que o comprometa cabe-lhe a si, na página do próprio site, sob o seu controlo.
O tripulante preenche tudo até ao último botão e para aí.

Pergunta-lhe depois num cartão de revisão que indica aquilo a que se compromete, lido da página tal como está nesse momento.
Numa viagem, isso é o trajeto, as datas e as horas, os passageiros, o vendedor, o total e a moeda, e as regras de bagagem e de tarifa.
O cartão também indica o que ainda é incerto e o que mudou desde a sua última escolha.
O botão indica a sua parte, como “Abrir o navegador e pagar”, ao lado de outro, como “Parar aqui”.

- Se o preço ou as condições mudarem depois da revisão, o tripulante para e volta a perguntar.
- Depois de pagar e devolver o controlo, o tripulante lê o que a página diz que aconteceu e guarda só o resultado, como uma referência de reserva.
  Os dados do cartão de pagamento que escreveu continuam ocultos para ele.
- Se a página não o confirmar, o tripulante diz claramente que não sabe se foi concluído.
  Nunca volta a enviar, e verifica onde o site o lista, como nas suas reservas, antes de lhe perguntar.
- O navegador nunca envia um formulário duas vezes: recarregar uma página que respondeu a um formulário não o envia outra vez.

## Ficheiros e descargas {#files-and-downloads}

Um ficheiro que uma página descarrega, incluindo um que descarregue enquanto tem o controlo, é guardado com as provas da tarefa, e a Atividade da tarefa regista cada um.
Se um desses ficheiros contiver uma chave, como uma que acabou de criar enquanto tinha o controlo, o tripulante recebe uma cópia com a chave oculta e põe o ficheiro completo num cartão para o guardar.
Isto abrange ficheiros de texto, como uma tabela de chaves ou um ficheiro de definições, e ficheiros que só contêm chaves; o Infinitary não vê o interior de um PDF, de um ficheiro comprimido ou de uma imagem.
Quando uma página pede um ficheiro, o tripulante só lhe pode dar um ficheiro da cópia de trabalho da tarefa.
Um ficheiro que ele não tenha cabe-lhe a si dar: o tripulante pede-lho num cartão que lhe passa o navegador.

## Nos seus outros computadores {#on-your-other-computers}

Uma tarefa executada noutro dos seus computadores tem lá o seu navegador.
Pode vê-lo e assumir o controlo a partir de qualquer janela, como faria com um navegador no computador que está a usar.
Esse computador mantém os seus próprios sites com sessão iniciada, e a lista de [sites privados](#private-sites) também se aplica lá.
Uma página de lá que peça um ficheiro enquanto tem o controlo espera pelo tripulante, já que o seletor de ficheiros do Infinitary não chega a esse computador.
Veja [Os seus outros computadores](/pt-pt/your-other-computers/).

## A partir do telemóvel ou tablet {#from-your-phone-or-tablet}

As apps do Infinitary para iPhone, iPad e Android também mostram o navegador de uma tarefa, por isso pode iniciar sessão num site só com o telemóvel à mão.
Prima o botão de um cartão de pedido, como “Abrir o navegador e iniciar sessão”, ou **Abrir navegador** num cartão, ou escolha **Navegador** no registo da tarefa.

Sempre que assume o controlo, o telemóvel pede primeiro o Face ID, a sua impressão digital ou o seu código.
Se assumiu o controlo noutro ecrã, o telemóvel mostra a página e pede isso uma vez antes de a poder usar ali.
A página adapta-se então ao seu telemóvel:

- toque para clicar, arraste com um dedo para deslocar, e junte ou afaste dois dedos para reduzir ou ampliar a imagem;
- toque num campo para escrever, com o teclado e as palavras-passe guardadas do próprio telemóvel;
- mantenha um dedo na página para copiar e colar.

**Devolver o controlo** pergunta o que podem fazer as próximas tarefas, como no seu computador, e o tripulante continua.

Se sair da app, mantém o controlo, e qualquer uma das suas janelas pode devolvê-lo.
O seletor de apps não mostra a página, e o seu telemóvel não guarda as imagens da página nem o que escreve.
Para usar uma chave de acesso ou dar um ficheiro à página, assuma o controlo a partir de um computador.
Se um site também permitir iniciar sessão com um código curto, o tripulante pode oferecer isso no cartão dele.
