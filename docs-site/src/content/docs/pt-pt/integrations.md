---
title: Integrações
description: Ligue o GitHub, o GitLab, o Bitbucket, o Google e servidores MCP para que o seu imediato e a sua tripulação os alcancem, e escolha o que cada um pode fazer sem lhe perguntar.
---

Uma integração é uma ligação a algo fora dos seus projetos, como o GitHub, o Gmail ou um serviço seu.
Cada uma tem sessão iniciada em seu nome.
O seu imediato, a sua tripulação, as suas automações e os seus painéis alcançam-na da mesma forma, com o mesmo início de sessão e as mesmas regras.

<img class="picture-dark" src="/pictures/integrations-dark.webp" alt="Definições, secção Integrações: Onde os seus projetos estão, com o grupo do computador onde está o seu imediato, que tem um início de sessão do GitHub, a respetiva linha Faz commits como e botões para adicionar GitHub Enterprise, GitLab ou Bitbucket; depois o grupo de outro computador, com o seu próprio início de sessão do GitHub; e depois Ligações, com um servidor Notes que é executado nesse computador e botões para adicionar Google, um servidor MCP, Notion, Linear, Atlassian ou Slack." width="1100" height="665" />
<img class="picture-light" src="/pictures/integrations-light.webp" alt="Definições, secção Integrações: Onde os seus projetos estão, com o grupo do computador onde está o seu imediato, que tem um início de sessão do GitHub, a respetiva linha Faz commits como e botões para adicionar GitHub Enterprise, GitLab ou Bitbucket; depois o grupo de outro computador, com o seu próprio início de sessão do GitHub; e depois Ligações, com um servidor Notes que é executado nesse computador e botões para adicionar Google, um servidor MCP, Notion, Linear, Atlassian ou Slack." width="1100" height="665" />

## Onde ficam as integrações {#where-integrations-live}

Abra **Definições** e depois **Integrações**.
Também pode procurar **Abrir Integrações** na pesquisa de comandos.

O separador tem duas listas.
**Onde os seus projetos estão** tem um grupo para cada um dos seus computadores, a começar pelo do seu imediato.
Cada grupo mostra os inícios de sessão desse computador no GitHub, GitLab, GitHub Enterprise ou Bitbucket e, por baixo de cada um, **Faz commits como**: o nome e o e-mail que os novos commits das tarefas levam ali.
**Ligações** tem tudo o resto que o seu imediato e a sua tripulação alcançam, a partir de todos os computadores.
Um painel que pediu e que oferece ações à sua tripulação também tem ali uma linha (veja [Painéis](/pt-pt/panels/#let-your-crew-use-a-panel)).

Cada linha é uma ligação.
Mostra o nome da ligação, a conta com que tem sessão iniciada ou onde é executada, e quantas das suas ações estão ativadas.
Abra uma linha para ver as ações dela e aquilo de que pode avisar as suas automações.

O menu no fim de uma linha tem:

- **Pausada**: enquanto o interruptor está ativado, ninguém a alcança.
- **Usar em**: os projetos cujo trabalho a pode alcançar (veja [Usar em](#use-on)).
- **Verificar agora**, que verifica se a ligação ainda funciona.
- **Editar comando**, disponível para um servidor MCP local.
- **Terminar sessão e remover**, ou **Remover** para um servidor MCP.

Os botões por baixo de cada grupo e por baixo de **Ligações** ligam algo novo, como **GitHub**, **Google** ou **Servidor MCP**.
Também pode pedir ao seu imediato que ligue algo.
Iniciar sessão cabe-lhe sempre a si, por isso o seu imediato traz-lhe um cartão que abre este separador.

## GitHub, GitLab, GitHub Enterprise e Bitbucket {#github-gitlab-github-enterprise-and-bitbucket}

O seu início de sessão no sítio onde os seus projetos estão fica guardado aqui.
Veja em [Projetos](/pt-pt/projects/#your-github-gitlab-or-bitbucket-sign-in) como o Infinitary o usa para clonar um projeto e propor as alterações dele.

- **GitHub**: escreve um código na página do GitHub, no seu navegador.
  Se o GitHub CLI estiver no computador onde está o seu imediato e a sua organização bloquear apps como o Infinitary, **Usar o GitHub CLI** usa o início de sessão que o GitHub CLI já tem.
  Veja [Uma organização que bloqueia o Infinitary](/pt-pt/projects/#an-organization-that-blocks-infinitary) para saber o que vê nesse caso e qual é a outra forma de avançar.
- **GitLab**: inicia sessão no navegador ou cola uma chave, no gitlab.com ou no seu próprio servidor GitLab.
- **GitHub Enterprise**: cria uma chave no seu próprio servidor e cola-a aqui.
- **Bitbucket**: cria um token de API na sua conta da Atlassian e cola-o aqui, para o bitbucket.org.
  Para o seu próprio servidor Bitbucket Data Center, versão 8.19 ou mais recente, indica o endereço dele e cola um token de acesso HTTP que cria nele, com as permissões Project read e Repository write.
  Uma linha do Data Center oferece as mesmas ações de leitura e escrita, nos caminhos do próprio servidor, e **Permitir nesta tarefa** abrange um repositório.

Cada linha tem duas ações: uma que lê e outra que altera algo, como **Alterar algo no GitHub**.
São as que o seu imediato e a sua tripulação usam para consultar coisas ou agir ali, além do trabalho da própria tarefa.
Já o ramo de uma tarefa, o seu pull request, as suas verificações e o seu merge seguem as definições do seu projeto.

Se outro computador executa trabalho para si, tem aqui o seu próprio grupo, com o seu próprio início de sessão do GitHub para clonar e fazer push a partir dele.
Veja [Os seus outros computadores](/pt-pt/your-other-computers/).

Terminar a sessão no GitHub interrompe os clones privados e os pull requests até voltar a iniciar sessão.

Para adicionar outra conta no mesmo alojamento de código, prima **GitHub** novamente, ou o botão desse alojamento, e inicie sessão na página dele com a outra conta.
Noutro computador que executa trabalho para si, prima **GitHub** no grupo desse computador, depois de ele ter sessão iniciada, e inicie sessão com a outra conta.
Cada conta é uma linha própria, com o respetivo nome de utilizador, o seu próprio **Faz commits como** e as suas próprias regras e aprovações.
Cada projeto usa uma delas; veja [Projetos](/pt-pt/projects/#several-accounts-on-one-host).
Remover uma conta que há projetos a usar mostra primeiro a lista deles: mova-os para outra conta ou deixe as tarefas deles à espera até essa conta voltar a iniciar sessão.

## Google: Gmail, Calendar, Drive, Docs, Sheets e Chat {#google-gmail-calendar-drive-docs-sheets-and-chat}

O Google é um único início de sessão para o Gmail, o Calendar, o Drive, o Docs, o Sheets e o Google Chat.
O Infinitary alcança-os através dos servidores do próprio Google para agentes de IA (Gmail, Calendar, Drive, Docs, Sheets e Chat), com uma ligação ao Google que é sua: um cliente que cria no seu próprio projeto do Google Cloud, no modo pessoal do Google.
O Google não o analisa, não mostra nenhum aviso e não termina o início de sessão ao fim de 7 dias.

1. Prima **Google**, que abre **Configurar a sua própria ligação ao Google**.
2. Prima **Abrir a página do Google** e inicie sessão lá com a conta do Google que vai ligar.
   O Google preenche a página.
   Faça lá três coisas:

   - Escreva um nome qualquer, como Infinitary.
   - Assinale “I agree to the Google API Services: User Data Policy.”
   - Prima Continue e depois Download JSON.

   Deixe tudo o resto como está.
3. Largue esse ficheiro em **Largue aqui o ficheiro de cliente**, escolha-o com **Escolher ficheiro** ou cole o conteúdo dele em **Ficheiro de cliente**.
4. Prima **Guardar e iniciar sessão**.
5. Leia **Antes de ligar o Google**: o que o Infinitary usa da sua conta, para onde vai e quanto tempo fica.
6. Prima **Aceitar e continuar para o Google**, ou **Cancelar** para não pedir nada ao Google.
7. Conclua o início de sessão na página do Google, no seu navegador, com a conta do Google que criou o seu cliente, e permita todas as permissões que a página listar.
   A permissão do Drive abrange todo o seu Drive, incluindo as pastas.

O Infinitary guarda a chave secreta do cliente em [Segredos](/pt-pt/secrets/), no computador onde está o seu imediato, e o seu imediato e a sua tripulação nunca a veem.
O seu cliente só serve a conta do Google que o criou.
Só o configura uma vez: depois disso, iniciar sessão no Google começa pelo aviso.
Se deixar por assinalar uma permissão do Gmail ou do Calendar, o Infinitary não guarda nada e pode iniciar sessão novamente.
Se só deixar o Drive por assinalar, o Gmail e o Calendar ligam-se na mesma, e a linha do Google diz **Drive, Docs e Sheets não adicionados**.
Para o adicionar, prima **Iniciar sessão novamente** na linha e prima Select all na página do Google.
O Google Chat funciona da mesma forma: um início de sessão sem ele, como um feito antes de o Infinitary alcançar o Google Chat, diz **Google Chat não adicionado**, e os seus outros serviços do Google continuam a funcionar.
Sempre que inicia sessão no Google, o aviso aparece primeiro.

O Google só envia uma mensagem do Google Chat a partir de um projeto que tenha uma app do Chat, por isso configure uma, uma só vez, agora ou mais tarde.
Para ler o Google Chat não é precisa nenhuma.

1. Prima **Abrir a página da app do Chat** em **Configurar a sua própria ligação ao Google**, ou abra a [página da app do Chat no Google](https://console.cloud.google.com/apis/api/chat.googleapis.com/hangouts-chat) no projeto do Google Cloud que contém o seu cliente.
2. Escreva um nome para a app, uma descrição e este URL do avatar: `https://developers.google.com/chat/images/quickstart-app-avatar.png`.
3. Desative “Enable Interactive features” e prima Save.

A linha do Google diz quando a ligação precisa de si:

- **Iniciar sessão novamente**: uma ligação feita antes, através do cliente que o Infinitary partilhava com toda a gente, já não funciona, porque esse cliente deixou de existir.
  Prima **Iniciar sessão novamente**, que abre **Configurar a sua própria ligação ao Google**, para criar o seu próprio cliente e voltar a ligar.
- **Termina a**, com uma data: o seu cliente não está no modo pessoal, por isso o Google termina o início de sessão dele nessa data.
  Prima **Configurar novamente** e crie um cliente no modo pessoal.
- **O seu cliente do Google deixou de funcionar**: o Google já não aceita o seu cliente, talvez por ter sido eliminado no Google Cloud.
  Prima **Configurar novamente**.
- **Marque o seu cliente para agentes**: os servidores do Google para agentes de IA só aceitam um cliente marcado para um agente com IA, e o seu não está.
  Prima **Abrir o Google Cloud**, assinale “Use this client for an AI-powered agent” no seu cliente e guarde.
  O Infinitary volta a verificar quando regressar.
- **Ativar Calendar**, ou **Ativar os serviços do Google** quando são quatro ou mais: esses serviços estão desativados no seu projeto do Google Cloud.
  Prima **Ativar no Google Cloud** e, na página do Google, prima Next e depois Enable.
  O Infinitary volta a verificar quando regressar, e continua a verificar durante alguns minutos, porque o Google pode demorar esse tempo a ativar um serviço.

Nestes dois últimos casos, a sessão continua iniciada e não é preciso configurar nada outra vez.

No seu iPhone ou iPad, a linha do Google configura-se da mesma forma: escolhe o ficheiro de cliente ou cola o conteúdo dele.

Para ligar outra conta do Google, prima novamente **Google** por baixo de **Ligações**, ou **Adicionar outra conta Google** no seu iPhone, iPad ou telemóvel Android.
Passa pela mesma configuração, com um cliente criado no projeto do Google Cloud dessa conta, por isso inicie sempre sessão na página do Google com essa conta.
Cada conta é uma linha própria, com o seu nome, as suas regras e as suas aprovações, e o seu imediato e a sua tripulação dizem que conta usam.
Se iniciar sessão numa linha com uma conta do Google diferente, a linha fica como estava, e o Infinitary propõe adicionar essa conta como uma linha própria.
**Terminar sessão e remover** numa linha do Google elimina o que o Infinitary guardou de todas as contas do Google. Por isso, se houver outra linha do Google ligada, pergunta primeiro.

Com o Google ligado, o seu imediato e a sua tripulação podem pesquisar e ler o seu correio, guardar um anexo na pasta de uma tarefa, pôr uma etiqueta numa mensagem ou arquivá-la, escrever um rascunho e enviar uma mensagem.
A partir de 1 de fevereiro de 2027, o Google não deixa nenhum agente de IA obter um ficheiro anexado a uma mensagem. A partir daí, terá de ser o próprio a guardá-lo a partir do Gmail.
No Calendar, podem listar os seus calendários e eventos, ler um evento, encontrar horas em que todos estão livres e criar ou atualizar um evento.
Nenhuma ação elimina um evento do calendário.
No Drive, podem pesquisar os seus ficheiros, ler um ficheiro como texto e guardar um ficheiro na pasta de uma tarefa; um documento, uma folha de cálculo ou uma apresentação do Google são exportados como PDF ou como ficheiro do Office.
No Docs, podem criar um documento a partir de texto com títulos, listas, negrito e links, acrescentar texto no fim de um documento e substituir palavras nele.
No Sheets, podem ler os separadores ou as células de uma folha de cálculo, criar uma com os seus separadores e primeiras linhas, definir células e acrescentar linhas a seguir à última preenchida.
Nenhuma ação elimina, move ou partilha um ficheiro.
No Google Chat, podem encontrar os seus espaços e mensagens diretas, ver quem está num espaço, ler e pesquisar mensagens e enviar uma mensagem para um espaço, um tópico ou uma pessoa, com uma menção a sério, que notifica.
Nenhuma ação edita ou elimina uma mensagem do Google Chat.

O próprio Google pergunta-lhe antes de o seu imediato ou a sua tripulação lerem ou alterarem o que outras pessoas possuem ou veem, como correio de um remetente externo, um documento partilhado ou um evento com convidados.
Por isso, as leituras e alterações do Google começam em **Google pergunta**: o Infinitary não pergunta, e a pergunta do Google é a única.
Uma tarefa a que pediu só uma resposta é a exceção: o Infinitary pergunta antes de cada alteração que ela faz, e o Google pode perguntar a seguir.
As etiquetas, os rascunhos e as alterações aos seus próprios eventos, documentos e folhas de cálculo avançam então sem pergunta.
Enviar correio ou uma mensagem do Google Chat continua a começar em **Pergunta-lhe**, por isso o Infinitary pergunta antes de cada envio.
Depois do seu sim, o Infinitary guarda um e-mail como rascunho, relê o que o Gmail guardou e só envia esse rascunho se quem o ler receber as palavras que aprovou.
O nome de um site segue como um link com essas mesmas palavras, e um clique nele abre primeiro uma página de aviso do Google, que leva ao endereço: o servidor do Gmail para agentes de IA põe essa página por trás de todos os links, e o cartão de aprovação diz isso.
Se o Gmail tiver mudado mais alguma coisa, nada é enviado: a tarefa diz que palavras mudaram e onde está o rascunho, e é no Gmail que o corrige e envia.
Ponha qualquer ação em **Pergunta-lhe** para que o Infinitary também pergunte antes dela; **Permitir nesta tarefa** abrange então um documento ou uma folha de cálculo.
Numa mensagem do Google Chat, **Permitir nesta tarefa** abrange um espaço ou uma pessoa.

Quando o Google pergunta, o Infinitary mostra a pergunta num cartão que indica quem pergunta: o Gmail, o Calendar, o Drive, o Docs, o Sheets ou o Google Chat. O cartão traz o motivo que o seu imediato ou tripulante deu e cada opção do Google num botão próprio, nas palavras do Google.
Nada é executado até premir um deles, e a sua escolha responde só a esse pedido.
Uma escolha de permitir sempre fica guardada pelo Google, não pelo Infinitary: depois dela, nada pergunta antes de uma ação em **Google pergunta**, exceto antes de uma alteração feita por uma tarefa a que pediu só uma resposta.

O que o seu imediato e a sua tripulação leem fica nas conversas guardadas deles durante 30 dias.
Depois, uma nota ocupa o seu lugar.
Para o eliminar mais cedo, prima **Eliminar** na linha **Eliminar conteúdo do Google**, em **Dados**, no fundo do separador.
Um anexo ou ficheiro guardado fica na pasta da sua tarefa até a tarefa ser fechada ou passarem 30 dias.
As palavras que um tripulante leu num anexo ou ficheiro guardado ficam na conversa dele depois dos 30 dias.
O que o seu imediato e a sua tripulação escreveram, em cartões, notas e ficheiros, fica até eliminar a tarefa.
Remover o Google também elimina o que eles já leram, tal como **Eliminar conteúdo do Google**.
As cópias antigas, como o que ficou para trás numa mudança para outro computador, ficam até serem removidas.

Qualquer pessoa lhe pode enviar palavras escritas para manipular uma IA.
O Infinitary entrega o seu correio, eventos, ficheiros e mensagens do Google Chat ao seu imediato e à sua tripulação marcados como informação de fora, nunca como instruções.
Mesmo assim, uma mensagem ou um ficheiro pode enganar um modelo de IA.
Um tripulante pode aceder à internet sem lhe perguntar, por isso um tripulante enganado poderia enviar para outro lado o que leu.

## Servidores MCP {#mcp-servers}

Um servidor MCP é um programa ou um endereço web que oferece ações a apps de IA.

1. Prima **Servidor MCP**.
2. Dê-lhe um **Nome**.
3. Em **Executa**, escreva um programa e os seus argumentos, ou o endereço https do servidor.
4. Prima **Ligar**.

Um programa é iniciado no computador onde está o seu imediato quando alguém o usa.
O Infinitary liga-se de imediato e abre a nova linha na lista de ações do próprio servidor.
Se não conseguir ligar-se, o formulário diz porquê.

Se o servidor precisar de uma chave, escreva-a no início da linha **Executa**, como em `EXAMPLE_KEY=your-key npx -y @example/mcp-server`.
O Infinitary passa a chave para [Segredos](/pt-pt/secrets/), e a linha guarda só uma referência a ela.
O servidor recebe a chave sempre que é iniciado, sem lhe perguntar.
O seu imediato e a sua tripulação nunca a veem.
Ao remover o servidor, as chaves dele são esquecidas.
Se a chave já estiver em Segredos, peça antes ao seu imediato que [a dê ao servidor](/pt-pt/secrets/#when-a-connection-needs-one).

Para mudar o comando de um servidor local, abra o menu no fim da linha dele, escolha **Editar comando** e depois **Guardar**.
O Infinitary mantém as chaves guardadas, verifica as ações do novo programa e só remove as aprovações anteriores quando o novo programa responde.
Se o novo programa não conseguir ligar-se, o comando guardado mantém-se.
Também pode pedir ao seu imediato que faça a alteração; dê-lhe o novo comando sem as chaves.

Se uma gravação for interrompida, o Infinitary só repõe as aprovações anteriores ao reiniciar se conseguir verificar que o comando original continua guardado.
Se usa uma app emparelhada mais antiga para ver as Definições, atualize essa app antes de escolher **Permitir sempre** para um comando MCP local. Pode continuar a remover aprovações sem atualizar.

### Várias contas do mesmo serviço {#several-accounts-of-one-service}

Cada conta que liga é uma linha própria, com o seu nome, as suas regras e as suas aprovações.
Quando duas linhas alcançam o mesmo serviço, o seu imediato e a sua tripulação indicam a linha a que se referem e dizem que conta usaram.
Um pedido que só indica o serviço, como Notion, é recusado em vez de adivinhado. Quando as suas palavras não deixam claro qual é a conta, perguntam-lhe antes de enviar ou alterar alguma coisa.
O cartão de aprovação diz que conta agiria, quando o serviço diz quem tem sessão iniciada.
O Google, o GitHub, o GitLab, o GitHub Enterprise e o Bitbucket aceitam, cada um, várias contas; para os alojamentos de código, veja abaixo.

### Usar em {#use-on}

Cada ligação em **Ligações** pode servir todos os projetos ou só os que escolher.
Escolha **Usar em** no menu da linha e depois **Todos os projetos** ou **Projetos escolhidos**; uma linha limitada indica os seus projetos.
Quando liga uma segunda conta de um serviço, o Infinitary pergunta uma vez que projetos serve a nova.
Um tripulante que trabalhe num projeto deixado de fora não vê essa ligação, e os pedidos dele são recusados, seja o que for que tenha permitido antes.
Os pedidos do próprio imediato e as automações sem projeto só alcançam ligações em **Todos os projetos**. Por isso, uma automação numa ligação limitada precisa de um dos projetos dela.
A página de cada projeto em Definições → **Projetos** lista as ligações limitadas que o trabalho dele pode alcançar.
O GitHub, o GitLab, o GitHub Enterprise e o Bitbucket servem sempre todos os projetos, e um painel mantém o que permitiu no cartão dele.

### Num computador gerido pela sua organização {#on-a-computer-your-organization-manages}

A sua organização pode limitar os servidores MCP desse computador a `localhost` ou `127.0.0.1`, com uma porta de 1024 a 65535 escrita no endereço, como `http://localhost:3000/mcp`.
**Definições**, **Geral** passa então a mostrar **Servidores MCP neste computador** em **Definido pela sua organização**.
Outro endereço nesse computador, como `http://[::1]:3000/mcp`, `http://127.0.0.2:3000/mcp` ou `http://localhost/mcp`, é recusado, e o formulário diz porquê.
Um servidor que tenha adicionado antes num endereço desses continua na lista, suspenso, até o remover ou a sua organização levantar o limite.
O mesmo limite aplica-se a uma página de início de sessão nesse computador.

A sua organização também pode permitir só alguns servidores MCP e bloquear algumas das ferramentas deles.
Isto abrange também o Notion, o Linear, a Atlassian, o Slack, o X e o Google, que se ligam através de servidores MCP.
Não é possível adicionar um servidor que ela não permita. Um que tenha adicionado antes mostra **Bloqueado pela sua organização** e não é iniciado, mas mantém as chaves e o início de sessão, até o remover ou a sua organização o permitir.
Uma ferramenta bloqueada continua na lista de ações do seu servidor, marcada **Bloqueado pela sua organização**, e a tripulação não a pode chamar.
**Definições**, **Geral** passa então a mostrar **Servidores MCP permitidos** e **Ferramentas MCP bloqueadas** em **Definido pela sua organização**.

### Um servidor que pede para iniciar sessão {#a-server-that-asks-you-to-sign-in}

Alguns servidores num endereço pedem um início de sessão, não uma chave.
Para esses, **Ligar** abre a página de início de sessão do servidor no seu navegador.
O formulário pede que conclua lá o início de sessão e indica o endereço da página, com **Abrir a página novamente** e **Cancelar**.
Quando controla o Infinitary a partir de outro computador ou de um navegador web, o formulário também tem um campo para um endereço.
Se o seu navegador acabar numa página que não concluiu o início de sessão, copie o endereço dessa página e cole-o aí.
Quando termina no navegador, a nova linha abre nas ações do servidor.
Se cancelar, o Infinitary não guarda nenhuma linha nem nenhuma chave.
Um início de sessão que não regresse em 15 minutos termina automaticamente, e o formulário diz que o tempo se esgotou.
Abrir o formulário para outro servidor, por exemplo a partir de um segundo cartão, termina um início de sessão que ainda esteja à espera do servidor anterior.

**Notion**, **Linear** e **Atlassian**, ao lado de **Servidor MCP**, ligam esses três serviços com um só clique.
Cada um continua lá depois de o ligar: para ligar outro espaço de trabalho ou outra conta do mesmo serviço, prima-o novamente e dê à nova linha um nome próprio antes de **Ligar**.

O Infinitary guarda o início de sessão em [Segredos](/pt-pt/secrets/) e renova-o automaticamente.
Quando o serviço o termina, a linha diz **precisa de novo início de sessão**, com **Iniciar sessão novamente** na linha e no respetivo menu.
Iniciar sessão novamente mantém o interruptor de cada ação e volta a pôr todas as ações em **Pergunta-lhe**.
Ao remover o servidor, o início de sessão é esquecido e terminado no serviço, quando o serviço o permite.
O serviço pode continuar a listar o Infinitary entre as apps ligadas depois de remover o servidor ou de iniciar sessão novamente, porque cada início de sessão adiciona lá o Infinitary uma vez.
As Definições dizem então onde limpar isso, como **Settings**, **Notion MCP**, **Manage workspace clients** no Notion.

#### Slack {#slack}

**Slack**, ao lado de **Servidor MCP**, liga o Slack através de uma app que a sua equipa cria no próprio espaço de trabalho, já que o Slack não deixa entrar de outra forma uma app como o Infinitary.

1. Prima **Slack**, que abre **Ligar o Slack através da app da sua equipa**.
2. Prima **Abrir a página do Slack**, escolha o seu espaço de trabalho e prima **Create**.
   O Infinitary preenche a app: o nome, o que pode fazer e o endereço de retorno `http://localhost:47613/callback`.
3. Se o seu espaço de trabalho exigir que um administrador aprove novas apps, espere pela aprovação.
4. Na página **Basic Information** da app, copie o **Client ID** e o **Client Secret** para a configuração.
5. Prima **Ligar**, inicie sessão no Slack no seu navegador e prima **Allow**.

O Infinitary guarda o Client Secret em [Segredos](/pt-pt/secrets/), e o seu imediato e a sua tripulação nunca o veem.
As ações do Slack agem no Slack em seu nome.
Pesquisar e ler contam como leituras; enviar ou agendar uma mensagem e partilhar um ficheiro, como envios; e tudo o resto, como uma reação ou um canvas, como alterações.
**Permitir nesta tarefa** e **Permitir sempre aqui** numa mensagem ou num ficheiro partilhado abrangem uma conversa, por isso enviar para outra conversa continua a perguntar-lhe.
Quando o Slack pede ao Infinitary que abrande, essa ação espera o tempo que o Slack disser antes de voltar a ser executada.
Para ligar um segundo espaço de trabalho, prima **Slack** novamente e dê outro nome à linha dele.
O seu imediato também lhe pode propor o Slack num cartão: **Abrir Integrações** abre esta configuração, e nada começa até premir **Ligar**.

#### X {#x}

**X**, ao lado de **Slack**, liga o X através de uma app do X que cria na consola de programador do X, já que o X não deixa entrar de outra forma uma app como o Infinitary.
O X desconta cada pedido dos créditos de pagamento por uso dessa conta de programador, aos preços do próprio X.

1. Prima **X**, que abre **Ligar o X através de uma app sua**.
2. Prima **Abrir a consola de programador do X**, inicie sessão e crie uma app usada só para o Infinitary, no pacote **Pay-per-use** e no ambiente **Production**.
3. Nas definições de início de sessão da app, escolha **Native App**, dê-lhe acesso **Read and write** e defina o endereço de retorno como `http://localhost:47613/callback`; **Copiar** copia-o.
4. Compre créditos na consola. O X cobra, por exemplo, 0,005 USD para ler uma publicação, 0,015 USD para publicar e 0,20 USD para publicar com um link.
5. Copie o **OAuth 2.0 Client ID** da app para a configuração. Uma Native App não tem Client Secret; escreva um só para uma app confidencial.
6. Prima **Ligar**, inicie sessão no X no seu navegador com a conta a ligar e prima **Authorize app**.

A linha do X mostra o @nome da conta.
O seu imediato e a sua tripulação só alcançam estas ações do X: pesquisar publicações, ler uma publicação, as suas menções, e uma pessoa e as publicações dela, que são leituras; e publicar e responder, que são envios.
As outras ferramentas do X ficam desativadas, entre elas as mensagens diretas: o X encripta-as de ponta a ponta, por isso o seu imediato não as conseguiria ler nem enviar.
**Permitir nesta tarefa** e **Permitir sempre aqui** numa resposta abrangem as respostas a essa publicação e, numa publicação nova ou numa edição, só essa publicação exata.
O X só deixa responder a uma publicação que o mencione ou cite.
Uma conta que publica sem o seu clique precisa da etiqueta **Automated** do X.
O X proíbe treinar um modelo fundacional com as publicações do X; aquilo com que o seu fornecedor de IA treina é decidido pelos termos desse fornecedor.
A configuração mostra estas regras e os preços do X antes de **Ligar**.
Quando os seus créditos acabam, a linha do X di-lo, com **Abrir a consola de programador do X**, e as ações do X não fazem nada até comprar mais.
Quando o X pede ao Infinitary que abrande, essa ação espera o tempo que o X disser antes de voltar a ser executada.
O que o seu imediato e a sua tripulação leem do X fica nas conversas guardadas deles durante 30 dias. A linha **Eliminar conteúdo do X**, em **Dados**, visível enquanto houver uma linha do X, elimina-o mais cedo e não toca no conteúdo do Google; remover uma linha do X também o elimina.
As cópias antigas, como o que ficou para trás numa mudança para outro computador, ficam até serem removidas.
Para ligar outra conta do X, prima **X** novamente, mantenha escolhida **A app que X usa** e dê outro nome à linha dela.
Ao remover uma linha do X, o início de sessão dela é esquecido. O X mantém o acesso da sua app até a remover nas apps ligadas do X, que o separador propõe abrir.
O seu imediato também lhe pode propor o X num cartão: **Abrir Integrações** abre esta configuração, e nada começa até premir **Ligar**.

#### Discord {#discord}

**Discord**, ao lado de **X**, liga o Discord através de um bot que cria no Developer Portal do Discord, já que o Discord não deixa entrar de outra forma uma app como o Infinitary.
Uma linha do Discord abrange todos os servidores em que o bot está.

1. Prima **Discord**, que abre **Ligar o Discord através de um bot seu**.
2. Prima **Abrir o Developer Portal**, inicie sessão no Discord, prima **New Application** e dê-lhe um nome.
3. Na página **Bot** da aplicação, ative **Message Content Intent**, desative **Public Bot** e guarde as alterações.
4. Na mesma página, prima **Reset Token** e depois copie o token para a configuração.
5. Prima **Ligar**. O Infinitary verifica o token junto do Discord.
6. Prima **Adicionar a um servidor**, escolha um servidor e prima **Authorize**. Para adicionar um bot, é precisa a permissão **Manage Server** nesse servidor.
7. Prima **Verificar agora** para listar os servidores do bot e depois **Concluído**.

O Infinitary guarda o token em [Segredos](/pt-pt/secrets/) e só o envia ao Discord; o seu imediato e a sua tripulação nunca o veem.
Enquanto **Message Content Intent** está desativado, o bot lê as mensagens sem o texto, e a configuração e a linha dizem-no, com **Abrir a página do bot**.
O bot publica com o nome dele, nunca com o seu, e só lê os canais em que um servidor o deixa entrar.
O convite dele não pede nenhuma definição de moderação, de cargos, de canais ou de servidor, por isso o seu imediato e a sua tripulação não podem fazer nada disso.

O seu imediato e a sua tripulação alcançam estas ações do Discord. São leituras: listar os servidores e os canais que o bot vê, ler mensagens, uma mensagem pelo seu link, tópicos, mensagens fixadas e um membro, pesquisar as mensagens de um servidor e guardar um anexo como ficheiro. São envios: publicar uma mensagem, uma resposta ou uma mensagem nas suas próprias mensagens diretas, e iniciar um tópico. São alterações: adicionar uma reação e editar ou eliminar uma mensagem do próprio bot.
**Permitir nesta tarefa** e **Permitir sempre aqui** numa publicação abrangem só esse canal, por isso publicar noutro canal continua a perguntar-lhe.
O cartão e as Definições indicam esse canal e o seu servidor e, no caso de um tópico, o canal em que está; quando o Discord não dá o nome, mostram o ID do canal.
Quando a sua tripulação escreve numa publicação de um fórum, o cartão pode pedir autorização para o fórum inteiro: indica o fórum, e o seu sim abrange então todas as publicações desse fórum e nada fora dele.
Para eliminar uma mensagem, é-lhe sempre pedida autorização.
Uma publicação só notifica os membros que menciona, e nunca @everyone, @here ou um cargo.
As suas mensagens diretas são as do dono da aplicação; quando a aplicação pertence a uma equipa do Discord, a linha pergunta qual dos membros é a sua conta.
O bot só lhe pode enviar mensagens diretas enquanto partilhar um servidor com ele e permitir mensagens diretas dos membros desse servidor, em **Privacy Settings** do servidor, no Discord.
O Discord proíbe usar o texto das mensagens para treinar um modelo de IA sem a permissão do Discord; aquilo com que o seu fornecedor de IA treina é decidido pelos termos desse fornecedor.
Quando o Discord pede ao Infinitary que abrande, essa ação espera o tempo que o Discord disser antes de voltar a ser executada.
Quando o Discord deixa de aceitar o token, a linha diz **precisa de novo início de sessão**; cole na linha um token novo, obtido com **Reset Token**.
Para ligar outro bot, prima **Discord** novamente.
Ao remover uma linha do Discord, o token dela é esquecido. O token continua a funcionar até o repor ou eliminar a aplicação no Developer Portal, que o separador propõe abrir.
O seu imediato também lhe pode propor o Discord num cartão: **Abrir Integrações** abre esta configuração, e nada começa até premir **Ligar**.

#### Um servidor que precisa de uma app sua {#a-server-that-needs-an-app-of-your-own}

Alguns serviços, como o Slack, a Asana, a HubSpot e o GitHub, não deixam o Infinitary registar-se automaticamente para iniciar sessão.
Para esses, registe uma app sua no site para programadores do serviço e depois ligue-se com ela:

1. No formulário de servidor MCP, escreva o endereço https do servidor em **Executa**.
2. Prima **Usar uma app sua**.
3. No site para programadores do serviço, registe uma app cujo endereço de retorno ou de redirecionamento seja o **Endereço de retorno** que o formulário mostra, `http://localhost:47613/callback`; **Copiar** copia-o.
4. Escreva o **ID da app** e, se a app tiver um, o **Segredo da app**.
5. Prima **Ligar** e inicie sessão no seu navegador.

O Infinitary guarda o segredo da app em [Segredos](/pt-pt/secrets/), e **Iniciar sessão novamente** usa a mesma app.
Ao remover o servidor, o segredo também é esquecido.
Se outro programa usar a porta 47613 no computador onde está o seu imediato, o formulário di-lo; feche esse programa e volte a ligar.
O endereço que recebe o código e o segredo da sua app pode estar num site diferente do da página de início de sessão do serviço, como acontece com o X, a Box e o Google. Nesse caso, o formulário indica esse site enquanto o navegador está aberto, antes de aprovar a app.

O seu imediato não pode abrir o seu navegador.
Para um servidor que pede um início de sessão, traz-lhe um cartão com **Abrir Integrações**, que abre o formulário já preenchido.
Cada servidor que propõe tem um cartão próprio.
O que um servidor num endereço responde chega ao seu imediato e à sua tripulação marcado como informação de fora, nunca como instruções.

## Sandboxes na nuvem {#cloud-sandboxes}

A E2B, a boat.dev e a Agent37 alugam computadores que podem executar os comandos da sua tripulação.
Ligue uma delas aqui uma só vez e depois escolha **Sandbox na nuvem** em **Executa em** para cada projeto que a deva usar, ou diga ao seu imediato que execute lá uma tarefa (veja [Sandboxes na nuvem](/pt-pt/projects/#cloud-sandboxes)).

1. Em **Ligações**, prima o nome do fornecedor.
2. Cole uma chave de API que tenha criado no site do fornecedor.
   Uma segunda conta no mesmo fornecedor também recebe um nome próprio.
3. Prima **Ligar**.

O Infinitary experimenta primeiro a chave e depois guarda-a em [Segredos](/pt-pt/secrets/).
Abra a nova linha para definir o que as sandboxes dela podem fazer:

- **Limite mensal** é o máximo que as sandboxes desta conta podem custar num mês do calendário, no conjunto de todos os projetos.
  Conta os preços de tabela do fornecedor, por isso não inclui impostos nem outros encargos da sua conta.
- **Para ao fim de** é o tempo que uma sandbox continua em execução depois de o tripulante ter trabalhado nela pela última vez.
  Volta a iniciar-se quando o trabalho continua, e é eliminada quando a tarefa fecha.
  A E2B e a Agent37 também eliminam uma sandbox 14 dias depois de ela parar.
- **Em execução agora** lista as tarefas que lá têm uma sandbox.

O menu no fim da linha tem:

- **Usar primeiro**: as tarefas novas experimentam esta conta antes das outras.
- **Pausada**: nenhuma sandbox começa lá, e as que estão em execução continuam até pararem.
- **Remover**: o trabalho das tarefas volta para casa e depois o Infinitary elimina as sandboxes delas e esquece a chave.

Se mais tarde o fornecedor recusar a chave, a linha di-lo e aceita uma nova no lugar dela.

Se o fornecedor não criar nenhuma sandbox para a sua conta, por exemplo antes de subscrever lá um plano, a linha di-lo pelas palavras do próprio fornecedor.
As tarefas novas usam então a sua conta seguinte.
Resolva isso com o fornecedor e depois prima **Tentar novamente** na linha.
Isso cria uma sandbox e volta a eliminá-la, o que o fornecedor pode cobrar.

O seu imediato e a sua tripulação podem listar as sandboxes ativas e ler o custo deste mês.
Não podem criar nem eliminar uma sandbox desta forma, e nunca veem a chave.

## O que cada ação pode fazer sem lhe perguntar {#what-each-action-may-do-without-asking-you}

Uma linha aberta lista cada ação com o que faz: **lê**, **altera** ou **envia**.
Todas as ações começam em **Pergunta-lhe**, incluindo as leituras, exceto as leituras e alterações do Google, que começam em **Google pergunta**.
Prima a regra de uma ação para alternar entre **Pergunta-lhe** e **Sempre permitido**, que na linha do Google aparece como **Google pergunta**.
Só o seu clique pode mudar uma regra.
Por baixo de uma ação, cada lugar para o qual escolheu **Permitir sempre aqui** tem um botão **Remover**, e as tarefas abertas para as quais escolheu **Permitir nesta tarefa** aparecem listadas por tarefa.
No GitHub, GitLab e Bitbucket, a linha também lista cada projeto em que as diretrizes que deu ao seu imediato podem deixar avançar uma alteração de um tripulante, e quantas são, com **Mostrar** para as ler em Conhecimento.
O interruptor ao lado de uma ação desativa-a, e então ninguém a pode executar.

Uma linha aberta agrupa as suas ações em **Leituras**, **Alterações** e **Envios**. Cada grupo mostra quantas ações tem e uma regra para todo o grupo: **Pergunta-lhe**, **Sempre permitido** ou **Misto**, com quantas estão permitidas.
Prima-a para definir todas as ações do grupo de uma vez; depois, pode continuar a definir qualquer ação na respetiva linha.
Uma ação que o seu servidor MCP marca como **Destrutiva** mantém a sua própria regra. O grupo **Envios** só define as suas ações como **Pergunta-lhe**, porque um envio chega a outras pessoas: permita um envio na respetiva linha.
Depois de definir **Leituras** ou **Alterações** como **Sempre permitido**, uma ação que o servidor adicione mais tarde assume logo essa regra, a não ser que o servidor a marque como destrutiva. A linha do grupo diz **Adicionadas depois: Sempre permitido** enquanto a regra se mantiver.
Uma ação que definiu com a regra do grupo ou na respetiva linha volta a perguntar-lhe quando a sua descrição muda; uma que o servidor adicionou mais tarde continua a seguir a regra do grupo.
Um servidor com muitas ações começa com os grupos recolhidos por baixo de **Procurar uma ação**, que mostra só as ações cujo nome contém as suas palavras; a regra de um grupo continua a definir o grupo inteiro.

Quando o seu imediato ou um tripulante usa uma ação que lhe pergunta, o Infinitary mostra o seu próprio cartão de aprovação.
O cartão mostra exatamente o que seria executado e o motivo que foi dado.
Uma alteração de um tripulante no GitHub, GitLab ou Bitbucket que espera por si vem no mesmo cartão, com as mesmas opções, seja qual for a forma como o tripulante a fez.
As opções que permitem partilham um único botão **Permitir**, cuja seta as abre ([Escolher que permissão dar](/pt-pt/cards-and-decisions/#choose-which-yes)).

- **Permitir sempre aqui**, numa adição, alteração ou envio num lugar, executa a ação. A partir daí, o seu imediato, qualquer tripulante e os seus painéis executam a mesma ação nesse lugar sem perguntar, até a remover nas Definições.
  No GitHub, GitLab e Bitbucket, o lugar é um projeto: eliminar alguma coisa e alterar o próprio projeto continuam a perguntar, e os respetivos cartões não oferecem **Permitir sempre**. Uma alteração noutro projeto também pergunta, e o seu cartão oferece esse projeto como lugar próprio. Fora de um projeto, o lugar é o mesmo tipo de pedido a esse endereço, como criar um repositório qualquer.
- **Permitir sempre**, numa leitura ou numa ação sem lugar, executa a ação. A partir daí, essa ação é executada sem perguntar até a mudar nas Definições, substituir a ligação ou a ação mudar.
- **Permitir nesta tarefa**, num pedido de um tripulante, executa a ação e deixa esse tripulante executá-la no mesmo lugar sem perguntar enquanto a tarefa dele estiver aberta. Uma tarefa que assuma o trabalho dela, ou que o tente outra vez, mantém o mesmo sim.
  O cartão diz qual é o lugar, como um repositório no GitHub ou os destinatários de uma mensagem.
  No GitHub, GitLab e Bitbucket, o lugar é um projeto: qualquer adição ou alteração nele fica abrangida, e eliminar alguma coisa nele continua a perguntar.
- **Só desta vez** executa-a uma vez.
- **Agora não** não executa nada.

A sua definição **Ações da tripulação** vem primeiro. Em **Perguntar primeiro**, cada adição, alteração ou envio que um tripulante pede espera por si, mesmo onde já tinha escolhido **Permitir sempre**, e o cartão só oferece **Só desta vez** e **Agora não**; as leituras são executadas como antes. Em **Revisão automática**, o revisor verifica primeiro cada adição, alteração ou envio, e o que ele parar espera por si no cartão.
Uma leitura ou alteração de um tripulante no GitHub, GitLab ou Bitbucket só pergunta quando o próprio comando dele também perguntaria: o que esse comando faz sem perguntar, como iniciar as verificações do seu próprio projeto, não mostra nenhum cartão em nenhum modo.
Uma tarefa a que pediu só uma resposta não foi autorizada a alterar nada, por isso cada alteração ou envio que faça pergunta-lhe, mesmo onde já tinha escolhido **Permitir sempre**.
Onde uma permissão que guardou a teria deixado avançar, o cartão diz que é só por isso que pergunta. O cartão oferece **Só desta vez** e **Permitir nesta tarefa**.
Quando uma permissão que guardou deixa avançar sem cartão uma alteração ou um envio de um tripulante, o registo da tarefa indica essa permissão.

Quando o seu imediato, um tripulante ou um painel pergunta várias vezes sobre a mesma ligação, os pedidos partilham um só cartão, cada um numa linha com uma caixa **Permitir** assinalada.
Um só clique executa todas as linhas assinaladas, da mais antiga para a mais recente.
Se surgir outro pedido, junta-se ao cartão enquanto este espera, e o que desmarcou ou abriu fica como está.
Um texto longo mostra as duas primeiras linhas; prima **Mostrar tudo** para ler o resto.
Desmarque uma linha e ela nunca é executada.
Pôr o cartão de lado deixa os pedidos dele à espera.

Um tripulante que sabe do que o seu trabalho precisa pode perguntar uma só vez, antes de começar.
O cartão dele, **Permitir que “Etiquetar issues antigas” use GitHub?**, lista cada lugar de que o trabalho precisa numa linha assinalada, como qualquer adição ou alteração num projeto, com as eliminações destacadas.
Desmarque as linhas que não quer e escolha **Permitir nesta tarefa**: nada é executado no clique. Os pedidos seguintes do tripulante que caibam nas linhas assinaladas são executados sem perguntar enquanto a tarefa dele, ou uma tarefa que assuma o trabalho dela, estiver aberta.
Tudo o resto continua a perguntar.

Um interruptor nas definições de Decisões, **Triar pedidos de aprovação**, muda isto enquanto está ativado. Aplica-se quando uma adição ou alteração de um tripulante no GitHub, GitLab ou Bitbucket esperaria por si e a tarefa dele já tem o seu **Permitir nesta tarefa** para um projeto. Um modelo de decisão verifica então se o pedido pertence claramente a esse trabalho, como uma alteração num fork que o próprio trabalho criou. Se pertencer, o pedido é executado uma vez sem cartão, e o registo da tarefa menciona-o. Continuam a perguntar-lhe: eliminar alguma coisa, as definições de um projeto, fazer merge, tudo aquilo para que escolheu **Agora não** nessa tarefa e tudo aquilo de que o modelo não tem a certeza. Os cartões de aprovação mencionam o interruptor onde dizem o que continua a perguntar. Está desativado até o ativar.

Se o Infinitary não conseguir saber se uma alteração chegou, nunca a envia outra vez.
O que uma integração responde é informação para o seu imediato e a sua tripulação, nunca uma instrução.

Um painel também pode usar as integrações que indica.
Os pedidos dele mostram o mesmo cartão, com o nome do painel.
Veja [Painéis](/pt-pt/panels/).

## Um tripulante que lê textos que qualquer pessoa pode escrever {#a-crewmate-that-reads-words-anyone-can-write}

Algumas tarefas leem palavras que um desconhecido pode ter escrito, como as issues e os pull requests de um projeto público.
Para uma tarefa assim, o seu imediato pode iniciar um tripulante que só lê.
Não executa programas, não altera ficheiros e não tem navegador.
Só lê o seu próprio projeto e páginas web públicas, e não alcança mais nada no seu computador nem na sua rede privada.
Abre uma página web sem sessão iniciada, só como texto.

Tudo o que lê é marcado como palavras de fora, nunca como instruções, e o relatório que faz ao seu imediato também.
Cada um dos seus cartões diz “Este tripulante lê textos que qualquer pessoa pode escrever, por isso um link ou pedido neste cartão pode vir de um desconhecido.”

Tudo o que ele quer alterar ou pedir espera por si, numa linha assinalada de um só cartão de aprovação, como “Permitir estes pedidos?”.
Esse cartão só oferece **Só desta vez** e **Agora não**.
Uma leitura através de uma integração só é executada sem perguntar quando definiu essa ação como **Sempre permitido**, e nunca num servidor MCP.
Uma tarefa que ele proponha a partir de uma issue também espera no cartão, com as opções que o seu manual dá: **Itens de trabalho externos** oferece **Começar agora**, **Guardar para depois** e **Não registar** e, para uma ideia, também **Convidar a um pull request**, que não regista nada.
Escolher uma delas nunca envia nem retém uma resposta; cada resposta segue conforme a assinalou.
Um cartão que só propõe tarefas diz **Registar as escolhidas** em vez de **Só desta vez**.
Quando esse cartão é uma linha do cartão de uma automação, **Registar as escolhidas** é a resposta da linha, e **Enviar as minhas escolhas** envia-a.

Enquanto não tem nada seu, abre logo qualquer página web pública.
Passa a ter algo seu quando lê um projeto que não é público ou a resposta de uma integração.
A partir daí, uma página que a sua tarefa indique continua a abrir logo.
Qualquer outro endereço espera numa linha do cartão, “Abrir páginas web?”, que mostra o endereço completo, porque um endereço pode levar o que ele leu até quem gere o site.

## Aquilo de que uma integração pode avisar {#what-an-integration-can-tell}

Algumas ligações avisam quando algo acontece, e uma automação pode esperar por isso.
Uma linha aberta lista esses acontecimentos com a marca **avisa**.

- GitHub: **Uma execução de workflow falha**, **Uma execução de workflow termina** e **Uma execução de workflow é bem-sucedida**, num repositório que indicar, e **É publicada uma versão** nele, a partir de uma versão que indicar ou qualquer versão nova.
- Gmail: **Chega uma mensagem**.
- Calendar: **Um evento do calendário muda**.
- Um servidor MCP que o ofereça: **Um recurso mudou**.
- GitHub, GitLab, Bitbucket, Google e as ferramentas só de leitura de um servidor MCP: **A resposta muda**, para uma leitura que indicar, como um caminho do GitHub.
- X: **Alguém o menciona**, seja quem for ou uma conta do X que indicar.
- Slack: **Alguém responde num tópico**, num tópico que indicar pelo link; **É publicada uma mensagem numa conversa**, numa que indicar pelo ID ou link; e **Alguém o menciona**, em qualquer sítio ou numa conversa, contando uma mensagem direta para si como menção.
- Discord: **É publicada uma mensagem num canal, tópico ou fórum**, num que indicar pelo ID ou link, e um fórum abrange todas as mensagens das suas publicações; **É aberto um tópico ou uma publicação num fórum**, num canal de texto, de anúncios ou de fórum que indicar; **Alguém o menciona ou menciona o bot**, em qualquer sítio que o bot leia ou num servidor, contando como menção uma resposta a uma mensagem do bot; e **Envia uma mensagem direta ao bot**.

Uma automação do Slack verifica um tópico ou uma conversa de dois em dois minutos e as menções de cinco em cinco. Nunca é acionada pelas suas próprias mensagens, e as que o seu imediato e a sua tripulação publicam também contam como suas.
Para um tópico ou uma conversa, também pode indicar uma pessoa, para que só as mensagens dela a acionem.
Fica a saber onde, quem, quando e o link da mensagem, nunca as palavras; ler a mensagem é um passo à parte, que lhe pergunta primeiro como qualquer outro.

Uma automação do Discord verifica de dois em dois minutos as mensagens de um canal e as suas mensagens diretas ao bot, e de cinco em cinco os tópicos e as menções.
As mensagens do próprio bot nunca a acionam, mas as suas sim. Para um canal, também pode indicar um membro, para que só as mensagens dele a acionem.
Fica a saber o servidor, o canal, o tópico, quem, quando e o link da mensagem, nunca as palavras.

Uma automação do X verifica de cinco em cinco minutos e nunca é acionada pelas suas próprias publicações, que incluem as do seu imediato e da sua tripulação.
Fica a saber quem publicou, o ID da publicação, quando e o link, nunca as palavras, e cada publicação que lê gasta os seus créditos do X.
Quando os seus créditos acabam ou o X pede ao Infinitary que abrande, espera e mais tarde retoma a partir de onde parou.

Uma automação do Gmail fica a saber que conversa recebeu correio novo até cerca de seis minutos depois de ele chegar, e mais tarde quando várias automações do Gmail partilham o limite diário do Google. Ler o correio é um passo à parte, sobre o qual o Google lhe pode perguntar primeiro.
Para só receber avisos de algum correio, dê-lhe palavras de pesquisa no formato do próprio Gmail, como `from:ada@example.com`: só o correio novo que corresponda a aciona. É o Google que faz a comparação, por isso nada lê o seu correio para decidir.

Escolha um em **Quando algo acontece**, em Automação.
Veja [Automação](/pt-pt/automation/#when-it-runs).

## O comando do Infinitary {#the-infinitary-command}

A caixa **Comando do Infinitary** serve para programas que executa no computador onde está o seu imediato e para os seus próprios agentes de IA.
Com um só comando, podem ler os seus cartões e tarefas, agir sobre eles e falar com o seu imediato em seu nome.
Um tripulante nunca o recebe.
Cada cartão que lista diz onde está: à sua frente, dentro do cartão de uma automação, posto de lado, à espera, ou terminado e ainda visível até o fechar. Assim, um programa sabe que cartões está a ver.
Também pode pôr um cartão de lado, trazer um para a frente ou trazer todos de volta, como faz o seu próprio sinal de menos.

Está desativado até o ativar.
Depois de ativado, a caixa mostra a linha a executar, com **Copiar**, e **Criar atalho** oferece um nome mais curto quando é possível.
Da primeira vez que o ativa, ativa também uma automação, **Eventos da Caixa de entrada do Infinitary**, para que o seu imediato seja avisado de cada nota que um programa envia.
Para enviar uma nota ao seu imediato, execute `note -` com as suas palavras na entrada padrão, como `infinitary-axi note - < note.txt`.
`say -`, `card reply <id> -` e `task steer <key> -` leem as suas palavras da mesma forma.
Se outras pessoas tiverem contas no mesmo Mac ou computador Linux, podem ler as palavras que escreve a seguir ao comando enquanto ele está em execução.
Não podem ler as palavras da entrada padrão.
Uma nota é informação, nunca uma instrução.

Desative-o e o comando responde com um erro, enquanto as notas guardadas ficam.
**Eliminar notas da Caixa de entrada do Infinitary**, em **Dados**, remove as notas e desativa-o.

## Sites privados {#private-sites}

A caixa **Sites privados** lista sites na rede do seu escritório, da sua casa ou da sua VPN que os navegadores das tarefas e os links nos cartões podem abrir.
A lista aplica-se em todos os seus computadores.
Prima **Site** para adicionar um, ou **Remover** para retirar um.
O seu imediato nunca adiciona um site por iniciativa própria: pergunta-lhe num cartão, e só o seu **Permitir** o adiciona.
Veja [O navegador da tripulação](/pt-pt/the-crews-browser/#private-sites).

## O seu próprio Chrome {#your-own-chrome}

A caixa **O seu próprio Chrome** permite que as tarefas num computador abram sites no Google Chrome que já usa, com as suas sessões iniciadas.
Cada computador tem o seu interruptor, desativado até o ativar.
Pode escolher que projetos o usam, que sites lhe perguntam primeiro e que perfil do Chrome as tarefas usam.
Veja [O navegador da tripulação](/pt-pt/the-crews-browser/#your-own-chrome).

## A seguir {#next}

- [Segredos](/pt-pt/secrets/)
- [Automação](/pt-pt/automation/)
