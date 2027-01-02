---
title: Gerir o Infinitary na sua organização
description: Para administradores. Nos computadores que gere, desative o navegador da tripulação, o acesso remoto, o Diagnóstico e os relatórios de utilização próprios de uma pessoa. Limite os sites que o navegador da tripulação abre e as contas em que inicia sessão, e peça uma autorização antes de outro dispositivo controlar um computador. Limite o que a tripulação faz por iniciativa própria e execute os seus próprios hooks antes de cada ação dela. Limite os servidores MCP que a tripulação alcança, as skills que lê e a origem dos seus manuais e painéis. Faça-o com um perfil do Mac, a Política de Grupo do Windows ou um ficheiro de política, e envie a utilização, os erros e um registo de auditoria para o seu próprio coletor.
---

Esta página destina-se a quem administra computadores que executam o Infinitary.
Uma política que defina desativa partes do Infinitary num computador que gere, e nem a pessoa que o usa nem os projetos em que trabalha podem voltar a ativá-las.
Para isto, o Infinitary não precisa de nenhuma conta nem de nenhum servidor nosso: cada computador lê a política em locais onde só um administrador pode escrever.

## O que pode desativar {#what-you-can-turn-off}

Cada definição é um interruptor: `true` desativa a parte correspondente, e `false`, ou a ausência da chave, não desativa nada.

| Chave | O que `true` desativa |
| --- | --- |
| `disableBrowser` | O navegador da tripulação. Nenhuma tarefa abre uma página web num navegador próprio, e as tarefas não têm o separador **Navegador**. Um navegador que já esteja aberto é fechado. |
| `disableRemoteAccess` | Todas as ligações de ou para outro dispositivo. Telemóveis, tablets e outros computadores não podem emparelhar-se nem ligar-se. Também param o Tailscale integrado, as ligações por SSH, as cópias do imediato guardadas noutro computador e as notificações no telemóvel. Só a janela e a linha de comandos do próprio computador gerido alcançam o seu imediato. |
| `disableDiagnostics` | O Diagnóstico. O Infinitary não guarda nem envia dados de Diagnóstico do computador gerido nem dos telemóveis emparelhados com ele, e esquece o ID de instalação e os eventos à espera de envio. Também não conta nenhum item adicionado a partir da **Comunidade**. |
| `disableCardSharing` | A partilha de cartões como links. Nenhum cartão oferece **Partilhar**, e os links abertos continuam na lista das Definições, para os copiar ou terminar. |
| `disableUsageConnection` | Os relatórios de utilização próprios da pessoa. Não é possível adicionar nem editar nenhuma ligação de relatórios nas Definições, e uma que já esteja guardada não envia nada, embora **Remover** continue disponível. Uma configuração de relatórios da empresa nas definições geridas do Claude Code não é esta ligação e continua a enviar relatórios. |
| `disableSecretsWithoutAsking` | **Sempre permitido** e **Permitir neste projeto** para os segredos guardados. Definições → **Segredos** mostra a opção desativada, o cartão de um segredo não oferece nenhuma das duas, e cada segredo que estava em “Sempre permitido” ou permitido num projeto volta a perguntar antes de cada uso. Ambas continuam guardadas e voltam a aplicar-se quando a política for retirada. |
| `disableTerminal` | Os terminais da própria pessoa. Nenhum se abre nesse computador, e os que estão abertos terminam. |

Cada computador lê a sua própria política.
Quando uma tarefa é executada noutro dos computadores da pessoa, segue a mais restritiva das políticas dos dois computadores. Assim, uma política no computador onde está o imediato também se aplica ao trabalho que ele envia para outro lado.
O Diagnóstico, a ligação de relatórios de utilização e os cartões partilhados só enviam dados do computador onde está o imediato, por isso é aí que se aplicam `disableDiagnostics`, `disableUsageConnection` e `disableCardSharing`.
É também nesse computador que os Segredos decidem cada uso, por isso `disableSecretsWithoutAsking` aplica-se aí.
No computador onde está o imediato, `disableTerminal` abrange todos os computadores alcançados através dele; em qualquer outro, só esse computador.

Uma versão do Infinitary que não conheça uma chave mostra-a nas Definições e não desativa nada por causa dela.

## Permitir só alguns tipos de ligação remota {#allow-only-some-kinds-of-remote-connection}

Em vez de desativar todas as ligações remotas, `allowRemoteAccess` enumera os tipos que continuam permitidos. Todos os tipos que deixa de fora ficam fechados nos dois sentidos.

| Tipo | O que permite |
| --- | --- |
| `phones` | Telemóveis e tablets: emparelhá-los, a ligação deles, o Tailscale integrado para um telemóvel longe do computador e as notificações no telemóvel. |
| `computer-windows` | A janela de outro computador a controlar o imediato do computador gerido, e a janela do computador gerido a controlar o de outro. |
| `work-computers` | Outros computadores que executam trabalho: emparelhá-los por um link, um comando ou o endereço, encontrar computadores próximos, o Tailscale integrado, as cópias do imediato lá guardadas, e assumir e mudar o imediato. |
| `this-computer-users` | Outra conta do computador gerido que executa trabalho. Liga-se pelo loopback do próprio computador, por isso este tipo, sozinho, não abre nada à rede. |

```json
{ "allowRemoteAccess": ["phones", "work-computers"] }
```

Uma lista vazia não permite nenhum tipo, tal como `disableRemoteAccess`.
Quando vários locais definem a lista, só continuam permitidos os tipos que todos incluem, e `disableRemoteAccess` prevalece sobre qualquer lista.
Um local que não possa ser lido não permite nenhum tipo.
Uma ligação de um tipo que sai da lista fecha-se de imediato.

`this-computer-users` não resiste a um reencaminhamento: se alguém passar pelo computador gerido uma ligação vinda de outro computador, esse outro computador conta como outra conta do computador gerido e pode receber trabalho.
O Infinitary não consegue distinguir os dois casos de forma fiável. Por isso, onde não se permite que outro computador execute trabalho, deixe de fora tanto `work-computers` como `this-computer-users`.

Cada exemplo traz a lista. No perfil do Mac, elimine `disableRemoteAccess` e as duas linhas do comentário à volta da lista. No Windows, ative **Allow only some kinds of remote access** e ponha um tipo em cada linha. Com ficheiros, elimine `disableRemoteAccess` de `managed-policy.json` e adicione `remote-access.json` a `managed-policy.d`.
No Windows, pôr essa política em **Desativado**, ou ativá-la sem nenhuma linha, não limita nada, tal como **Não configurado**. Para não permitir aí nenhum tipo, ative **Turn off remote access** (`disableRemoteAccess`).

## Perguntar à pessoa antes de outro dispositivo controlar um computador {#ask-the-person-before-another-device-drives-a-computer}

Há mais um interruptor, `requireLocalApproval`, que mantém o acesso remoto ativado, mas pergunta primeiro.
Num computador cuja própria política o defina como `true`, nenhum outro dispositivo controla o Infinitary enquanto a pessoa que está junto desse computador não autorizar:

- o imediato de outro computador, quando quer abrir aí uma conversa da tripulação, enviar-lhe mensagens, copiar um ficheiro dela, abrir ou usar aí um terminal ou atualizar aí o Infinitary;
- uma janela noutro computador, ou um telemóvel ou tablet, que controle o imediato que aí está.

A pessoa responde na janela do Infinitary nesse computador ou numa notificação do sistema com **Permitir** e **Agora não**. Num computador sem ecrã, responde com `work allow` e `work end` num terminal.
Para permitir que uma janela ou um telemóvel controle um imediato sem ecrã, execute `infinitary allow` num terminal no computador do imediato.
Um programa iniciado pela tripulação não pode responder.
Uma autorização indica o dispositivo que pediu e dura 8 horas, a menos que a pessoa a termine antes, nas Definições ou com `work end`.
Uma atualização pergunta sempre, indicando a versão instalada e a versão para a qual passaria.
Num terminal, `work allow --update` permite só essa atualização.
Enquanto um computador espera, a tarefa do outro dispositivo mostra **À espera de uma autorização em** e o nome desse computador.
Depois de **Agora não**, uma tarefa que o Infinitary colocou por iniciativa própria vai para outro computador. Uma tarefa que pôs nesse computador espera no seu backlog até a iniciar.

## Modos de aprovação e revisão automática {#approval-modes-and-automatic-review}

Cada pessoa escolhe **Ações da tripulação** em Definições → **Geral**: o que a sua tripulação faz sem o seu sim.
`allowedApprovalModes` limita os modos que a pessoa pode escolher, e `autoReview` dá ao revisor automático as regras da sua organização.

| Modo | Nas Definições | Um comando, um pedido web ou uma edição fora da cópia do projeto do próprio tripulante |
| --- | --- | --- |
| `full` | **Acesso total** | É executado. |
| `auto` | **Revisão automática** | É executado quando o revisor o permite. |
| `ask` | **Perguntar primeiro** | Só é executado depois do sim da pessoa num cartão que indica exatamente essa ação, uma única vez. |

Ler ficheiros, e editar dentro da cópia do projeto do próprio tripulante, é permitido em todos os modos.
O modo aplica-se a todos os modelos que a tripulação usa, seja qual for o fornecedor que os executa.
Os pedidos de uma integração e as escritas no GitHub encontram o modo dentro da verificação de consentimento da própria app. As leituras são feitas em todos os modos. Em **Revisão automática**, o revisor verifica cada alteração ou envio antes de qualquer sim anterior o deixar passar. Em **Perguntar primeiro**, cada alteração ou envio só é feito depois do sim da pessoa no seu próprio cartão, uma única vez.
Em todos os modos, uma tarefa que entrega o seu trabalho continua a escrever no seu próprio projeto no GitHub sem cartão nem revisão.

Enquanto nenhum local definir `allowedApprovalModes`, todos os modos são permitidos e **Acesso total** é a predefinição.
Quando um local a define, um modo só continua permitido se todos os locais que a definem o incluírem.
Quando não sobra nenhum, ou quando um local não pode ser lido, só `ask` é permitido.
Um modo que a política não permite aparece nas Definições, mas não pode ser escolhido. Uma tripulação cuja escolha não é permitida trabalha no modo permitido mais próximo que seja mais restritivo.

### As regras do revisor {#the-reviewers-rules}

Em **Revisão automática**, um revisor verifica cada uma dessas ações antes de ser executada.
Lê a ação, o objetivo da tarefa, as palavras da própria pessoa, o trabalho recente do tripulante e as regras. Confia nos repositórios remotos do próprio projeto e no alojamento onde o projeto está.
Por iniciativa própria, impede que dados de clientes ou pessoais, segredos ou credenciais vão para qualquer sítio em que não confie. Impede também um início de sessão, uma palavra-passe, um código ou um passo de autenticação multifator que a pessoa não tenha pedido.
Uma ação impedida só é executada depois do sim da pessoa num cartão.
Uma revisão que falhe, ou que demore mais de 20 segundos, também impede a ação.
O revisor é o modelo de decisão que a pessoa escolheu nas Definições. Quando nenhum responde, todas as ações sujeitas a revisão esperam pelo sim da pessoa.

`autoReview` acrescenta as suas regras, escritas em linguagem simples, nas quatro listas que a definição `autoMode` do Claude Code usa:

| Lista | As suas regras |
| --- | --- |
| `environment` | Dão a conhecer ao revisor a sua organização, como os repositórios, domínios e serviços em que ela confia. |
| `allow` | Indicam as ações que o revisor deixa executar. |
| `soft_deny` | Indicam as ações que o revisor impede, a menos que uma regra `allow` ou as palavras da própria pessoa as abranjam; o sim da pessoa ainda pode deixar executar uma. |
| `hard_deny` | Indicam as ações que o revisor impede sempre; nenhum sim deixa executar uma. |

As regras de todos os locais são reunidas.
Cada lista tem no máximo 64 regras, e todas as listas juntas no máximo 16 000 caracteres. Acima disso, **Revisão automática** não é permitida, porque uma regra nunca é cortada.

## Executar os hooks da sua organização {#run-your-organizations-hooks}

Um hook é um comando que verifica cada ação de um tripulante, antes ou depois de ser executada, e que a pode parar.
`hooks` define os hooks da sua organização, no mesmo formato da definição `hooks` do próprio Claude Code. Assim, pode copiar os hooks que a sua organização já dá ao Claude Code.
São executados antes dos hooks próprios de cada pessoa, em todas as ações que abrangem e em todos os modelos que a tripulação usa, quer a pessoa tenha ativado **Hooks** quer não.
`allowManagedHooksOnly` definido como `true` mantém só os hooks da sua organização. Os hooks próprios de cada pessoa e os dos seus projetos deixam de ser executados, e **Hooks** nas Definições mostra **Desativado** e não pode ser alterado até a chave ser retirada.

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          {
            "type": "command",
            "command": "/opt/example-org/bin/command-guard",
            "timeout": 30
          }
        ]
      }
    ]
  },
  "allowManagedHooksOnly": true
}
```

Cada evento contém grupos de hooks, e o `matcher` de cada grupo indica as ações que abrange em todos os modelos, como `Bash` para comandos de shell ou `Edit|Write` para edições e ficheiros novos.
Todos os tripulantes chamam as ferramentas do próprio Infinitary, como os relatórios e os cartões, através de comandos de shell como `infinitary-task-axi report`, por isso um hook de `Bash` também vê essas chamadas. Um hook de proteção que recuse comandos que não conhece tem de as deixar passar, ou a tripulação não consegue enviar relatórios.
O Infinitary executa hooks `command` em `PreToolUse`, antes de uma ação, e em `PostToolUse`, depois dela. As Definições mostram como não executado um hook de qualquer outro evento ou tipo.
Um hook responde como no Claude Code. Antes de uma ação, o código de saída 2 ou `deny` impede-a, e `ask` suspende-a à espera do sim da pessoa. Depois de uma ação, o código de saída 2 ou `block` faz falhar o resultado dela.
Um hook que não consiga arrancar, ou que ultrapasse o seu `timeout` em segundos (60 quando omitido), impede a ação ou, se já for depois dela, faz falhar o resultado.

Instale cada programa que um hook executa num caminho absoluto, numa pasta onde só os administradores possam escrever, porque quem pode alterar o programa decide o que o hook faz.
Um hook que o Infinitary não consiga executar tal como está escrito impede todas as ações que abrange, para que um erro nunca deixe passar uma ação. É o caso de um programa ou script indicado sem o caminho absoluto, um ficheiro da pasta do projeto, um `matcher` que não é uma expressão regular, um `shell` diferente de `bash` ou um `timeout` que não está entre 1 e 600 segundos.
O Infinitary não lê o filtro `if` do Claude Code, por isso um hook que o tenha é executado em todas as ações que o seu `matcher` abrange.

Os hooks de todos os locais são reunidos, e cada hook é executado uma vez, por muitos que sejam os locais que o indicam.
Um local que não possa ser lido não acrescenta nenhum hook e ativa `allowManagedHooksOnly`.
Quando uma tarefa é executada noutro dos computadores da pessoa, os hooks da política desse computador também são executados lá.
No Claude, um hook que também esteja nas definições geridas do próprio Claude Code fica a cargo do Claude Code. Este executa-o uma vez, segundo as suas próprias regras, a par dos hooks da pessoa e não antes deles.

Cada exemplo traz as duas chaves. No perfil do Mac, elimine as duas linhas do comentário à volta delas. No Windows, ative **Run your organization's hooks**, com os hooks como texto JSON numa só linha, e **Run only your organization's hooks**. Com ficheiros, adicione `hooks.json` a `managed-policy.d`.
Substitua o comando do exemplo pelo caminho do programa que instalou, porque, enquanto não houver lá um programa, o hook de exemplo impede todos os comandos de shell.

## Permitir só alguns servidores MCP {#allow-only-some-mcp-servers}

`allowedMcpServers` enumera os servidores MCP que podem ser executados, e `deniedMcpTools` as ferramentas que a tripulação não pode chamar neles, nos formatos de entrada das definições geridas do Claude Code.
Uma entrada indica um servidor por `serverUrl`, um endereço em que `*` representa qualquer sequência de caracteres, ou por `serverCommand`, o programa e os seus argumentos exatamente como são executados.
Um `serverUrl` é comparado em separado pelo esquema, host, porta e caminho, por isso um `*` no host nunca chega ao caminho. As maiúsculas e minúsculas do host, ou uma porta predefinida escrita, como `:443`, não mudam nada.
Um padrão sem caminho abrange todos os caminhos do servidor, e um sem porta abrange só a porta predefinida do esquema, por isso escreva `:*` para qualquer porta. Um padrão sem `://`, como `*`, é comparado com o endereço inteiro, por isso o seu `*` chega ao caminho.

```json
{
  "allowedMcpServers": [
    { "serverUrl": "https://mcp.notion.com/*" },
    { "serverUrl": "https://*.googleapis.com/*" },
    { "serverCommand": ["npx", "-y", "@modelcontextprotocol/server-memory"] }
  ],
  "deniedMcpTools": [
    { "serverUrl": "https://mcp.example.com/*", "tools": ["delete_page"] }
  ]
}
```

Quando vários locais definem `allowedMcpServers`, um servidor só é executado se todas as listas o indicarem. Uma lista vazia não permite nenhum, tal como um local que não possa ser lido.
Uma ferramenta recusada por qualquer local fica recusada.
O nome de uma ferramenta também pode conter `*`, por isso `delete_*` recusa todas as ferramentas cujo nome comece por `delete_`.
O Notion, o Linear, a Atlassian, o Slack e os serviços da Google também se ligam através de servidores MCP, reconhecidos por endereços como `https://mcp.slack.com/mcp` e `https://gmailmcp.googleapis.com/mcp/v1`.
Enquanto `allowedMcpServers` estiver definida, é recusado qualquer comando que defina `PATH` ou uma variável que carregue outro código, como `NODE_OPTIONS`, `LD_PRELOAD` ou `DYLD_INSERT_LIBRARIES`. Assim, um comando da lista executa só o seu próprio programa.
Um servidor que a lista deixa de fora não pode ser adicionado. Um que tenha sido adicionado antes deixa de funcionar e mostra **Bloqueado pela sua organização**, mantendo as chaves e o início de sessão, até a pessoa o remover ou a lista o permitir.
A linha do Google mostra **Bloqueado pela sua organização** quando a lista não permite nenhum dos serviços da Google, e o início de sessão é mantido. Enquanto a lista permitir alguns, as ações da tripulação nos outros são recusadas.
No Windows, escreva cada entrada como texto JSON numa linha própria, como `{"serverUrl":"https://mcp.notion.com/*"}`.
O Infinitary lê só estas chaves: `allowedMcpServers` e `deniedMcpServers` nas definições geridas do Claude Code limitam o Claude Code, não o Infinitary.
Cada exemplo traz as duas listas. No perfil do Mac, elimine as duas linhas do comentário à volta delas, onde cada entrada é um `<dict>` num `<array>`. No Windows, ative **Allow only some MCP servers** e **Block some MCP tools**. Com ficheiros, adicione `mcp-servers.json` a `managed-policy.d`.
Substitua as entradas do exemplo pelas suas, porque, até o fazer, a lista permite só os servidores que indica.

### Os endereços das ligações MCP do próprio Infinitary {#the-addresses-of-infinitarys-own-mcp-connections}

O Slack, os serviços da Google e as opções Notion, Linear e Atlassian das Definições ligam-se a estes endereços, por isso uma lista só permite cada um quando uma entrada corresponde ao seu endereço:

| Ligação | Endereço |
| --- | --- |
| Slack | `https://mcp.slack.com/mcp` |
| Gmail | `https://gmailmcp.googleapis.com/mcp/v1` |
| Google Calendar | `https://calendarmcp.googleapis.com/mcp/v1` |
| Google Drive | `https://drivemcp.googleapis.com/mcp/v1` |
| Google Docs | `https://docsmcp.googleapis.com/mcp/v1` |
| Google Sheets | `https://sheetsmcp.googleapis.com/mcp/v1` |
| Google Chat | `https://chatmcp.googleapis.com/mcp/v1` |
| Notion | `https://mcp.notion.com/mcp` |
| Linear | `https://mcp.linear.app/mcp` |
| Atlassian | `https://mcp.atlassian.com/v2/mcp` |

`https://*mcp.googleapis.com/*` abrange os seis serviços da Google e nenhum outro endereço da Google.
Um início de sessão do Google sem o Drive nem o Google Chat alcança só o Gmail e o Calendar, e a sua linha continua utilizável enquanto a lista permitir um dos dois.

### Servidores MCP neste computador {#mcp-servers-on-this-computer}

`restrictLoopbackMcp` definida como `true` limita um servidor MCP no computador gerido a um endereço escrito com `localhost` ou `127.0.0.1` e uma porta de 1024 a 65535, como `http://localhost:3000/mcp`.
Qualquer outra forma de escrever um endereço nesse computador é recusada antes de se estabelecer qualquer ligação: `[::1]`, outro endereço `127.`, `0.0.0.0`, outro nome desse computador, um endereço sem porta e uma porta abaixo de 1024.
Um servidor adicionado antes com um endereço desses continua na lista com **Remover**, mas não arranca. Um que já esteja em execução deixa de funcionar, até a pessoa o remover ou a chave ser retirada.
Uma página de início de sessão nesse computador indicada por um servidor segue a mesma regra.
Um servidor que o Infinitary inicia como programa não é alcançado por um endereço, por isso esta chave não o afeta; é `allowedMcpServers` que o limita.
Os pontos de escuta do próprio Infinitary nesse computador, como aquele a que um início de sessão regressa, não são servidores MCP e ficam como estão.

## Desativar as skills e os recursos próprios da pessoa {#turn-off-skills-and-the-persons-own-resources}

Há mais três interruptores, que decidem o que um tripulante lê além da sua tarefa e do código do seu projeto.

| Chave | O que `true` desativa |
| --- | --- |
| `disablePersonalResources` | As instruções e skills globais da própria pessoa e os seus próprios manuais, incluindo as cópias de manuais integrados. Um manual integrado que uma cópia tinha substituído volta a ser usado no lugar dela, e copiar um manual integrado é recusado. |
| `disableClaudePluginSkills` | As skills dos plugins do Claude Code que a pessoa ativou. |
| `disableRepositorySkills` | As skills das pastas do próprio projeto, em todos os modelos. O `AGENTS.md` do projeto, ou o seu `CLAUDE.md` quando não há aquele, continua a ser carregado, tal como os manuais que o Infinitary fornece. |

Uma conversa da tripulação lê estas chaves quando abre. Por isso, uma alteração aplica-se a partir do próximo início de uma tarefa, e uma conversa já aberta mantém o que leu.
Uma tarefa segue-as em todos os computadores em que é executada. Um computador que execute trabalho com `disablePersonalResources` não lê nenhum dos recursos da pessoa, nem a cópia enviada do computador do imediato nem os seus próprios.
O Antigravity carrega automaticamente as skills do próprio projeto, por isso, com `disableRepositorySkills`, nenhum tripulante arranca num modelo do Antigravity. Os modelos Claude e os dos outros fornecedores continuam a funcionar.
Um computador que execute trabalho com uma versão demasiado antiga para deixar de fora as skills do projeto não dá nenhuma resposta com `disableRepositorySkills`, e a tarefa espera até esse computador se atualizar. Um que seja demasiado antigo para deixar de fora as skills de plugins não recebe nenhum dos recursos da pessoa.

## Limitar o que o navegador da tripulação abre {#limit-what-the-crews-browser-opens}

Há mais cinco chaves que limitam o navegador da tripulação no computador onde é executado, sem o desativar.
Também para estas chaves, como para todas as outras, uma tarefa noutro dos computadores da pessoa segue a mais restritiva entre a política desse computador e a do computador onde está o imediato.

| Chave | O que faz |
| --- | --- |
| `browserBlockedUrls` | Uma lista de endereços que nenhuma página ou moldura do navegador da tripulação abre. |
| `browserAllowedUrls` | Uma lista dos únicos endereços que uma página ou moldura abre. Um endereço que esteja nas duas listas continua bloqueado. |
| `browserRequestHeaders` | Cabeçalhos que o navegador acrescenta a todos os pedidos para os endereços que cada regra indica. |
| `disableBrowserDownloads` | `true` impede o navegador de guardar qualquer ficheiro que um site ofereça. |
| `disableBrowserHttpOverride` | `true` retira **Abrir por http**, por isso o navegador nunca abre um site público por http sem encriptação. |
| `disableOwnChrome` | `true` desativa o Chrome da própria pessoa: todas as páginas que uma tarefa abre ficam no navegador do próprio Infinitary, seja qual for a definição da pessoa. |

Escreva cada endereço como na política `URLBlocklist` do Chrome, para poder colar tal como está uma lista que já mantenha para o Chrome:

- `example.com` abrange esse site e todos os nomes abaixo dele, em qualquer esquema e caminho;
- `.example.com`, com um ponto no início, abrange só o próprio `example.com`;
- `https://*` abrange todos os endereços https, e `*` todos os endereços;
- `example.com:8443` abrange só essa porta, e `example.com/admin` esse caminho e todos os caminhos abaixo dele.

`*.example.com` não corresponde a nada, tal como no Chrome; escreva antes `example.com`.
Um endereço com uma consulta, ou um endereço `file:`, aparece nas Definições como um endereço que esta versão não lê, e não corresponde a nada.

```json
{
  "browserBlockedUrls": ["example.com/admin", "files.example.net"],
  "browserAllowedUrls": ["example.com", "github.com"],
  "disableBrowserDownloads": true
}
```

As listas aplicam-se às páginas e molduras que o navegador abre, tal como a lista do Chrome: uma imagem ou um script que uma página carregue de um endereço bloqueado continua a ser carregado.
Quando vários locais definem uma lista de bloqueio, ficam bloqueados todos os endereços que qualquer um deles inclua.
Quando vários locais definem uma lista de permitidos, só continuam permitidos os endereços que todos incluem, por isso escreva as mesmas entradas em cada um.
Uma lista de permitidos também impede o navegador de abrir as páginas do próprio computador gerido, como um servidor de desenvolvimento ou uma pré-visualização que uma tarefa disponibilize. Inclua `localhost` e `127.0.0.1` para as manter.
O Chrome é muitas vezes configurado com uma `URLBlocklist` de `*` e exceções em `URLAllowlist`. Aqui, um endereço que esteja numa lista de bloqueio continua bloqueado, por isso ponha essas exceções só em `browserAllowedUrls` e deixe `*` fora de `browserBlockedUrls`.
Um local que não possa ser lido desativa o navegador da tripulação.

### Manter os inícios de sessão nas contas da sua organização {#keep-sign-ins-to-your-organizations-accounts}

Vários serviços de início de sessão limitam um navegador às contas da sua organização quando todos os pedidos que recebem levam um cabeçalho que indica essas contas.
Cada regra em `browserRequestHeaders` é um objeto com os endereços a que se destina (`urls`, escritos como acima), o `name` do cabeçalho e o seu `value`:

```json
{
  "browserRequestHeaders": [
    {
      "urls": ["google.com"],
      "name": "X-GoogApps-Allowed-Domains",
      "value": "example.com,example.org"
    }
  ]
}
```

| Serviço | Cabeçalho e valor | Endereços | Página do fornecedor |
| --- | --- | --- | --- |
| Restrições de inquilino v2 do Microsoft Entra | `sec-Restrict-Tenant-Access-Policy`: `<tenant ID>:<policy ID>` | `.login.microsoftonline.com`, `.login.microsoft.com`, `.login.windows.net`, `.login.live.com` e os outros hosts de início de sessão que a Microsoft indica | [Configurar as restrições de inquilino v2](https://learn.microsoft.com/entra/external-id/tenant-restrictions-v2) |
| Restrições de inquilino v1 do Microsoft Entra | `Restrict-Access-To-Tenants`: os domínios ou IDs dos seus inquilinos, separados por vírgulas; e `Restrict-Access-Context`: o ID do seu diretório | `.login.microsoftonline.com`, `.login.microsoft.com`, `.login.windows.net` | [Restringir o acesso a um inquilino](https://learn.microsoft.com/entra/identity/enterprise-apps/tenant-restrictions) |
| Google Workspace | `X-GoogApps-Allowed-Domains`: os seus domínios, separados por vírgulas | `google.com` | [Bloquear o acesso a contas pessoais](https://knowledge.workspace.google.com/admin/security/block-access-to-consumer-accounts) |
| Slack | `X-Slack-Allowed-Workspaces-Requester`: o ID do seu espaço de trabalho ou da sua organização; e `X-Slack-Allowed-Workspaces`: os IDs dos espaços de trabalho ou organizações permitidos, separados por vírgulas | `slack.com` | [Aprovar espaços de trabalho do Slack para a sua rede](https://slack.com/help/articles/360024821873) |
| Dropbox | O cabeçalho e o valor que a Dropbox dá à sua equipa para o controlo de rede | Os endereços que a Dropbox indica | [Controlo de rede](https://help.dropbox.com/security/network-control) |

O controlo de rede da Dropbox faz parte dos seus planos empresariais, e a Dropbox dá o cabeçalho a cada equipa em vez de o indicar na sua página. Por isso, peça ambos à Dropbox antes de escrever a regra.
Um serviço que precise de dois cabeçalhos leva duas regras com os mesmos endereços.

As regras de todos os locais acumulam-se.
Quando duas regras dão a um cabeçalho valores diferentes para o mesmo endereço, o navegador não abre nada nesse endereço, porque enviar qualquer dos valores enfraqueceria o outro. As Definições indicam o cabeçalho e os seus endereços.
O próprio navegador define alguns cabeçalhos, como `Host` e `Cookie`, e uma regra que indique um deles torna ilegível o local onde está.

Num Mac, escreva cada regra como um `<dict>` num `<array>`. Num ficheiro, escreva-a como os objetos acima. No Windows, escreva-a como o texto JSON de uma regra em cada valor numerado de uma subchave `browserRequestHeaders`, tal como as políticas de lista do Chrome, ou como um único `REG_SZ` com toda a matriz JSON.
As listas de bloqueio e de permitidos escrevem-se como qualquer outra lista: um `<array>` de itens `<string>` num Mac, e um `REG_MULTI_SZ` ou uma subchave de valores numerados no Windows.

## Permitir manuais e painéis só dos sítios que escolher {#allow-runbooks-and-panels-only-from-places-you-choose}

`allowedInstallSources` enumera os únicos sítios de onde o imediato pode adicionar um manual ou painel.
Cada entrada é uma linha de texto:

| Entrada | O que permite |
| --- | --- |
| `folder:/Library/Company/Runbooks` | Essa pasta e tudo o que está dentro dela, seguindo todos os links. |
| `git:github.com/your-company` | Endereços Git nesse host e sob esse caminho, por https ou ssh. |
| `npm:@your-company` | Pacotes npm nesse âmbito, ou um pacote pelo nome exato, do registo do próprio npm. |
| `npm:@your-company https://npm.example.com/` | O mesmo, do seu próprio registo, digam o que disserem as definições de npm da pessoa. |

```json
{ "allowedInstallSources": ["git:github.com/your-company", "npm:@your-company"] }
```

Uma lista vazia não permite nenhum sítio, e um local de política que não possa ser lido também não.
Quando vários locais definem a lista, uma origem tem de corresponder a uma entrada em cada um.
O Infinitary verifica a origem antes de descarregar seja o que for, e novamente quando a pessoa prime **Adicionar**.
Um manual ou painel adicionado anteriormente a partir de um sítio que a lista deixa de fora deixa de funcionar, e as Definições mostram-no como **Bloqueado pela sua organização**, com **Remover**.
Os manuais integrados continuam a funcionar, tal como os manuais e painéis que a pessoa cria.
Cada exemplo traz a lista. No perfil do Mac, elimine as duas linhas do comentário à volta dela. No Windows, ative **Allow runbooks and panels only from some places** e ponha uma entrada em cada linha. Com ficheiros, adicione `install-sources.json` a `managed-policy.d`.

## Descarregar os exemplos {#download-the-samples}

Cada exemplo define nove interruptores como `true`: os quatro de [O que pode desativar](#what-you-can-turn-off), `requireLocalApproval`, `restrictLoopbackMcp` e os três de [Desativar as skills e os recursos próprios da pessoa](#turn-off-skills-and-the-persons-own-resources).
Permite só **Revisão automática** e **Perguntar primeiro**, e dá uma regra de exemplo em cada lista de revisão.
Elimine uma chave, ou defina um interruptor como `false`, para deixar essa parte ativada, e substitua as regras de exemplo pelas suas.
Cada um traz também exemplos dos hooks da sua organização, de uma lista de servidores MCP e de uma lista de sítios de onde adicionar manuais e painéis, separados do resto até escrever os seus ([Executar os hooks da sua organização](#run-your-organizations-hooks), [Permitir só alguns servidores MCP](#allow-only-some-mcp-servers), [Permitir manuais e painéis só dos sítios que escolher](#allow-runbooks-and-panels-only-from-places-you-choose)).

- [Perfil de configuração do Mac](/policy/infinitary.mobileconfig) (`infinitary.mobileconfig`)
- [Modelo administrativo do Windows](/policy/Infinitary.admx) (`Infinitary.admx`) e [o respetivo ficheiro de idioma em inglês](/policy/en-US/Infinitary.adml) (`en-US/Infinitary.adml`)
- [Ficheiro de política](/policy/managed-policy.json) (`managed-policy.json`) e, para a pasta `managed-policy.d`, um [ficheiro de hooks](/policy/managed-policy.d/hooks.json), um [ficheiro de endereço da política](/policy/managed-policy.d/policy-address.json), um [ficheiro com a lista de acesso remoto](/policy/managed-policy.d/remote-access.json) que permite telemóveis e trabalho noutros computadores, um [ficheiro com a lista de servidores MCP](/policy/managed-policy.d/mcp-servers.json) e um [ficheiro de origens de instalação](/policy/managed-policy.d/install-sources.json)

## Onde está a política {#where-the-policy-lives}

O Infinitary lê todos os locais abaixo que contenham uma política, a cada arranque e novamente até 30 segundos depois de uma alteração, sem reiniciar.
Nada na pasta pessoal de quem usa o computador nem nos dados do próprio Infinitary é alguma vez lido como política.

| Computador | Local | Quem o escreve |
| --- | --- | --- |
| Mac | Um perfil de configuração com um payload de definições para `com.getinfinitary.infinitary`, que o macOS guarda em `/Library/Managed Preferences` | O seu serviço de gestão de dispositivos, ou um administrador que instale o perfil |
| Windows | `HKEY_LOCAL_MACHINE\SOFTWARE\Policies\Infinitary` e `HKEY_CURRENT_USER\SOFTWARE\Policies\Infinitary` | A Política de Grupo, ou qualquer ferramenta de gestão que importe modelos administrativos ou defina valores do registo |
| Mac | `managed-policy.json` em `/Library/Application Support/Infinitary` | Um administrador |
| Windows | `managed-policy.json` em `C:\ProgramData\Infinitary` | Um administrador |
| Linux | `managed-policy.json` em `/etc/infinitary` | Um administrador |

Além de `managed-policy.json`, também são lidos todos os ficheiros `.json` de uma pasta `managed-policy.d` ao lado dele, por isso pode acrescentar uma política por partes.

### Num Mac {#on-a-mac}

Carregue `infinitary.mobileconfig` no seu serviço de gestão de dispositivos como perfil personalizado e atribua-o aos Macs que gere.
O payload de definições do perfil tem o tipo `com.getinfinitary.infinitary`, e as suas chaves são as indicadas acima. Cada interruptor é `<true/>` ou `<false/>`, e `allowedApprovalModes` é um `<array>` de modos em `<string>`. `autoReview` é um `<dict>` cujas chaves são os nomes das listas, cada uma um `<array>` de regras em `<string>`. `hooks` é um `<dict>` cujas chaves são os eventos, cada um um `<array>` de grupos em `<dict>`.
Para experimentar num Mac, abra o ficheiro e depois aprove-o em Definições do Sistema → **Geral** → **Gestão de dispositivos** com a palavra-passe de um administrador.
Um perfil instalado para uma conta aplica-se só a essa conta.

### No Windows {#on-windows}

Copie `Infinitary.admx` para `C:\Windows\PolicyDefinitions` e `Infinitary.adml` para `C:\Windows\PolicyDefinitions\en-US`, ou para o arquivo central do seu domínio.
As políticas aparecem então em **Modelos Administrativos** → **Infinitary**, tanto em Configuração do Computador como em Configuração do Utilizador.
**Ativado** escreve o valor `1`, que desativa a parte correspondente, e **Desativado** escreve `0`, que não desativa nada.
**Limit the crew's approval modes** recebe os modos permitidos, um por linha, e **Automatic review rules** recebe as regras de cada lista, uma por linha. **Run your organization's hooks** recebe os hooks como texto JSON numa só linha, como mostra a sua explicação.
Sem os modelos, defina cada interruptor manualmente como um `REG_DWORD` de `1` em qualquer das duas chaves de política, e `allowedApprovalModes` como um `REG_MULTI_SZ` de modos. Defina `autoReview` como uma subchave com um `REG_MULTI_SZ` de regras para cada lista, com o nome da lista, e `hooks` como um `REG_SZ` com o texto JSON dos hooks.

### No Linux, ou como ficheiro em qualquer computador {#on-linux-or-as-a-file-on-any-computer}

Ponha `managed-policy.json` na pasta própria do sistema do computador, como no Linux:

```sh
sudo mkdir -p /etc/infinitary
sudo install -m 644 managed-policy.json /etc/infinitary/managed-policy.json
```

O ficheiro é um objeto JSON com as chaves indicadas acima. Cada interruptor é `true` ou `false`, `allowedApprovalModes` é uma matriz de modos, `autoReview` é um objeto com as quatro listas, cada uma uma matriz de regras, e `hooks` é um objeto de eventos, como se escreve nas definições do Claude Code.
Mantenha a pasta e os seus ficheiros com permissão de escrita só para administradores, porque quem puder eliminar um ficheiro de política pode anulá-la.
No Windows, crie manualmente `C:\ProgramData\Infinitary` e dê aos utilizadores padrão só acesso de leitura. Caso contrário, qualquer conta pode criar essa pasta e ser proprietária do que lá estiver.

## O valor mais restritivo prevalece {#the-strictest-value-wins}

Quando mais do que um local define uma chave, prevalece o valor mais restritivo: uma parte fica desativada quando qualquer local a desativa.
Um local que define uma chave como `false` nunca volta a ativar o que outro local desativou. Por isso, a única forma de anular uma definição é eliminá-la de todos os locais que a definem.
Em `allowedApprovalModes`, um modo só continua permitido quando todos os locais que definem a chave o incluem. `autoReview` reúne as regras de todos os locais, e `hooks` reúne os hooks de todos os locais.

Num Mac, a única exceção é uma chave definida tanto por um perfil para todo o computador como por um perfil para uma conta.
O macOS mantém só o valor do computador para essa conta, mesmo que seja menos restritivo, e não reúne listas, por isso o Infinitary nunca vê o valor da conta.
Ponha o valor mais restritivo no perfil do computador; uma chave que só o perfil da conta define continua a aplicar-se a essa conta.

Um local que contenha uma política mas não possa ser lido na íntegra conta como se desativasse todas as partes e permite só **Perguntar primeiro**. É o caso de um ficheiro que não é JSON válido ou de um valor do tipo errado.
As Definições indicam-no, para saber que local corrigir.

## Disponibilizar a política a partir do seu próprio endereço {#serve-the-policy-from-your-own-address}

Em vez de enviar sempre um novo perfil ou ficheiro, pode disponibilizar a política num endereço HTTPS seu, assinada com uma chave que só a sua organização tem.
Um local no computador indica o endereço com três chaves:

| Chave | Contém |
| --- | --- |
| `policyAddress` | O endereço, só `https`, sem nome de utilizador nem palavra-passe. |
| `policyKeys` | De uma a quatro chaves públicas Ed25519, em base64, que podem assinar a política. |
| `policyRefreshMinutes` | O intervalo entre leituras do endereço, de 15 a 1440 minutos; 60 quando omitido. |

Cada exemplo traz estas chaves. No perfil do Mac, elimine as duas linhas do comentário à volta delas. No Windows, ative **Read the policy from an address**. Com ficheiros, adicione `policy-address.json` a `managed-policy.d`.
No Windows, com **Desativado** ou **Não configurado** não é lido nenhum endereço, e todas as outras políticas que definir continuam a aplicar-se.
Substitua o endereço e a chave do exemplo pelos seus, porque ninguém tem a metade privada da chave de exemplo e a sua política nunca se aplica.

### O que o endereço responde {#what-the-address-answers}

O endereço responde com um objeto JSON de dois valores em base64: `policy`, os bytes exatos da política, e `signature`, a assinatura Ed25519 desses bytes.
A política é um objeto JSON com `serial`, um número inteiro que nunca diminui, uma hora `expires` opcional e qualquer uma das chaves acima:

```json
{ "serial": 1, "expires": "2027-06-30T00:00:00Z", "disableBrowser": true, "disableRemoteAccess": true }
```

Para criar uma chave e assinar uma política com o OpenSSL 3:

```sh
openssl genpkey -algorithm ed25519 -out policy-signing.pem
# The value for policyKeys:
openssl pkey -in policy-signing.pem -pubout -outform DER | base64
# Sign policy.json exactly as served, and write the answer:
openssl pkeyutl -sign -inkey policy-signing.pem -rawin -in policy.json -out policy.sig
printf '{"policy":"%s","signature":"%s"}' "$(base64 < policy.json | tr -d '\n')" "$(base64 < policy.sig | tr -d '\n')" > answer.json
```

Disponibilize `answer.json` no endereço e mantenha a chave de assinatura fora dos computadores que gere.
Fixe uma segunda chave para passar para uma nova sem interrupção.

### Como cada computador a lê {#how-each-computer-reads-it}

Cada computador lê o endereço quando o Infinitary arranca e depois a cada `policyRefreshMinutes`, sem nada no pedido que identifique o computador ou a pessoa.
Liga-se diretamente, sem proxy, e não segue redirecionamentos.
Só aplica uma cópia quando uma chave fixada verifica a assinatura, o número de série não é inferior ao da última aplicada e a cópia não expirou. Guarda a última cópia válida, que continua a aplicar-se enquanto o endereço não puder ser alcançado, até ao seu `expires`.
Antes da primeira cópia válida, e quando uma resposta está mal assinada, é mais antiga ou expirou, o endereço conta como ilegível, o que desativa todas as partes.

Para implementar por fases, dê a cada grupo de computadores um perfil ou ficheiro que indique o seu próprio endereço.

## O que as pessoas veem num computador gerido {#what-people-see-on-a-managed-computer}

Definições → **Geral** mostra **Definido pela sua organização**, só num computador que gere, com uma linha para cada chave que definir e o local de onde vem.
Nada aí pode ser alterado na app.
Um local que não possa ser lido, e as chaves ou valores que esta versão não conhece, têm cada um a sua própria linha.
A linha de um local que não possa ser lido também diz porquê, por exemplo por não haver resposta em 10 segundos ou por uma chave ter um valor do tipo errado, e desde quando.
Quando um perfil ou uma chave do registo já lidos uma vez não respondem em 10 segundos, a última leitura continua a aplicar-se durante, no máximo, 60 segundos. Uma linha diz desde quando não há resposta e até quando se aplica essa leitura. Depois disso, conta como um local que não pode ser lido.

<img class="picture-dark" src="/pictures/organization-policy-dark.webp" alt="Definições, Geral, com Definido pela sua organização entre Repor o Infinitary e Partilha: Navegadores das tarefas e Ligações de outros dispositivos mostram ambos Desativado, por causa do perfil de configuração." width="984" height="492" />
<img class="picture-light" src="/pictures/organization-policy-light.webp" alt="Definições, Geral, com Definido pela sua organização entre Repor o Infinitary e Partilha: Navegadores das tarefas e Ligações de outros dispositivos mostram ambos Desativado, por causa do perfil de configuração." width="984" height="492" />

- Com o navegador da tripulação desativado, uma tarefa não tem o separador **Navegador**, e um tripulante que peça um navegador é informado de que a sua organização o desativou.
  Os inícios de sessão em sites guardados anteriormente continuam na lista das Definições, com **Remover** ainda disponível.
- Com o acesso remoto desativado, Definições → **Dispositivos** diz que a sua organização o desativou e não oferece forma de emparelhar.
  Os dispositivos emparelhados continuam na lista e voltam a ligar-se quando a política for retirada, sem emparelhar outra vez.
  O iPhone ou iPad da pessoa mostra o computador gerido como fora de alcance.
  A primeira abertura oferece só **Este computador** como local onde está o imediato, com a linha da sua organização por baixo (veja [Primeira abertura](/pt-pt/first-launch/#on-a-computer-your-organization-manages)).
- Com só alguns tipos de ligação remota permitidos, Definições → **Dispositivos** indica os tipos que a sua organização permite e só oferece adicionar esses.
  O interruptor **Pode controlar o seu imediato** ou **Pode aceitar trabalho** de um computador emparelhado aparece desativado quando o seu tipo fica de fora, com a sua organização como motivo.
  A primeira abertura oferece só as opções que esses tipos deixam abertas: **Este computador** sempre, e **Outro computador** e **Um que já está em execução** só quando `computer-windows` é permitido.
  A linha sobre mudar o imediato mais tarde só aparece quando `work-computers` é permitido.
- Com o Diagnóstico desativado, a sua linha em Definições → **Geral** mostra **Desativado**, com o local que o define, em vez do interruptor.
- Com os relatórios de utilização desativados, a sua linha em Definições → **Inteligência** mostra **Desativado** da mesma forma e oferece só **Remover** para uma ligação já guardada.
- Quando é exigida uma autorização, a sua linha indica a regra, e cada autorização em vigor aparece na lista, com **Terminar todas as autorizações** ao lado.
- Com os modos de aprovação limitados, **Ações da tripulação** em Definições → **Geral** mostra todos os modos, mas só deixa a pessoa escolher um permitido. Diz também em que modo a tripulação trabalha quando a escolha da pessoa não é permitida.
  **Definido pela sua organização** enumera os modos permitidos e indica quantas regras tem cada lista de revisão.
- Com hooks definidos, **Hooks** em Definições → **Geral** mostra os hooks da sua organização em **Definidos pela sua organização**, só de leitura. Cada um aparece com o comando, o limite de tempo, o local de onde vem e a indicação de se é executado.
  Quando só os hooks da sua organização são permitidos, **Hooks** mostra **Desativado** com o local que o define, e os hooks próprios da pessoa não podem ser ativados nem alterados.
- Com a adição de manuais e painéis limitada, a linha **De onde vêm os manuais e painéis** enumera as suas entradas. Cada um que esteja bloqueado mostra **Bloqueado pela sua organização**, em Definições → **Manuais** ou em **Os seus painéis** em Definições → **Geral**.
- Com os servidores MCP limitados, um servidor que a lista deixa de fora mostra **Bloqueado pela sua organização** em Definições → **Integrações**, e uma ferramenta bloqueada é marcada da mesma forma entre as ações do seu servidor.
  Com `restrictLoopbackMcp` definida, **Servidores MCP neste computador** mostra **Limitado**, e o formulário de MCP diz porque recusa um endereço.
- Com as skills ou os recursos próprios da pessoa desativados, **Instruções e skills globais**, **Skills de plugins do Claude Code** ou **Skills do projeto** mostra **Desativado** em **Definido pela sua organização**. Os manuais próprios da pessoa em Definições → **Manuais** dizem que a sua organização os desativou.

Veja [Definições](/pt-pt/settings/#general) para o resto da secção Geral, e [O que sai do seu computador](/pt-pt/what-leaves-your-computer/) para o que cada parte envia.

## O que as chaves não abrangem {#what-the-keys-leave-out}

- A shell de um tripulante pode ainda executar um comando que abra o navegador predefinido da pessoa, como `open` num Mac ou `xdg-open` no Linux.
- As ferramentas do próprio Claude para obter páginas e pesquisar na web, e qualquer comando de rede que a shell de um tripulante execute, continuam a funcionar com o navegador da tripulação desativado.
- Os links e os inícios de sessão que a pessoa abre continuam a abrir no seu navegador predefinido.
- A app do iPhone e do iPad não lê nenhuma política própria: mostra como fora de alcance um computador com o acesso remoto desativado, sem referir a política.
- Com o acesso remoto desativado, o computador continua a alcançar os fornecedores de IA que usa e os alojamentos onde os projetos estão, e continua a procurar atualizações.
- Com `disableRepositorySkills` ativada, o `AGENTS.md` ou o `CLAUDE.md` de um projeto continua a chegar inteiro a todos os tripulantes. A shell de um tripulante pode ainda ler qualquer ficheiro do projeto, incluindo o ficheiro de uma skill.
- `allowedMcpServers` e `deniedMcpTools` limitam só as ligações MCP: o GitHub, o GitLab, o GitHub Enterprise, o Bitbucket e o comando Infinitary não são ligações MCP e ficam como estão.
- A shell de um tripulante pode executar qualquer programa que o seu modo de aprovação permita, incluindo um cliente MCP ou o próprio programa de um servidor, e nenhuma chave de MCP o vê. O que a shell executa é limitado por `allowedApprovalModes`, `autoReview` e `hooks`.
- Os tripulantes Claude nunca carregam o `.mcp.json` de um projeto, os conectores do claude.ai da pessoa nem os servidores MCP dos plugins do Claude Code dela, diga a política o que disser.

## Enviar a utilização, os erros e um registo de auditoria para o seu coletor {#send-usage-errors-and-an-audit-log-to-your-collector}

O Infinitary envia ao coletor OpenTelemetry da sua organização aquilo de que precisa para o usar em muitos computadores: a utilização de cada fornecedor de IA, os erros, um sinal de vida e um registo de auditoria do que a tripulação fez fora dos projetos da pessoa.
Não tem uma definição própria para isto: lê a configuração de relatórios nas definições geridas do Claude Code, o ficheiro que um administrador já usa para recolher os relatórios do próprio Claude Code.
É o próprio Infinitary que lê esse ficheiro, por isso um computador onde ninguém usa o Claude Code nem inicia sessão nele também envia relatórios.
Nada nas definições da própria pessoa se sobrepõe a isto, e ela não pode retirá-lo na app.

Cada computador lê as suas próprias definições geridas e envia os seus próprios erros, sinal de vida e eventos de auditoria.
O computador onde está o imediato envia a utilização de todas as tarefas, incluindo as que executa nos outros computadores da pessoa.
Definições → **Geral** indica o host do seu coletor em **Definido pela sua organização**.

### O ficheiro de definições geridas {#the-managed-settings-file}

Ponha o ficheiro onde o Claude Code lê as suas definições geridas em cada sistema:

| Computador | Local |
| --- | --- |
| Mac | `/Library/Application Support/ClaudeCode/managed-settings.json` |
| Windows | `C:\Program Files\ClaudeCode\managed-settings.json` |
| Linux | `/etc/claude-code/managed-settings.json` |

O Infinitary lê as mesmas definições quando o seu serviço de gestão de dispositivos as entrega de outra forma que o Claude Code leia, como um perfil do Mac para `com.anthropic.claudecode` ou o registo do Windows.
Descarregue um exemplo para começar:

- [Definições geridas para um Mac ou Linux](/policy/claude-code/managed-settings.json) (`claude-code/managed-settings.json`)
- [Definições geridas para o Windows](/policy/claude-code/windows/managed-settings.json) (`claude-code/windows/managed-settings.json`)

```json
{
  "env": {
    "CLAUDE_CODE_ENABLE_TELEMETRY": "1",
    "OTEL_METRICS_EXPORTER": "otlp",
    "OTEL_LOGS_EXPORTER": "otlp",
    "OTEL_EXPORTER_OTLP_PROTOCOL": "http/protobuf",
    "OTEL_EXPORTER_OTLP_ENDPOINT": "https://otel.example.com:4318",
    "OTEL_LOG_TOOL_DETAILS": "1",
    "OTEL_RESOURCE_ATTRIBUTES": "department=engineering"
  },
  "otelHeadersHelper": "/usr/local/bin/otel-headers"
}
```

| Chave | O que faz |
| --- | --- |
| `CLAUDE_CODE_ENABLE_TELEMETRY` | `1` ativa os relatórios. |
| `OTEL_METRICS_EXPORTER` | `otlp` envia as contagens de utilização e o sinal de vida. |
| `OTEL_LOGS_EXPORTER` | `otlp` envia o registo de cada pedido de IA, os erros e o registo de auditoria. Sem esta chave, não são enviados erros nem eventos de auditoria. |
| `OTEL_EXPORTER_OTLP_PROTOCOL` | `http/protobuf`, `http/json` ou `grpc`. |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | O endereço do seu coletor. A chave própria de cada sinal, como `OTEL_EXPORTER_OTLP_LOGS_ENDPOINT`, também funciona. |
| `OTEL_LOG_TOOL_DETAILS` | `1` acrescenta endereços completos, comandos e dados de entrada das integrações ao registo de auditoria, e as mensagens de erro aos erros. Omita-a para enviar só sites e nomes. |
| `OTEL_RESOURCE_ATTRIBUTES` | Etiquetas suas, como uma equipa, em todos os registos. |
| `otelHeadersHelper` | Um comando que mostra os cabeçalhos que o seu coletor pede, como um token. |

O cliente do próprio Claude Code lê o mesmo ficheiro e envia os seus próprios relatórios, por isso o trabalho de todos os fornecedores chega com os mesmos nomes.
Com um ficheiro de definições geridas que use `policyHelper`, o Infinitary não envia nada, porque nunca sabe o que esse auxiliar decide.

### Manter o token do coletor fora do ficheiro {#keep-the-collectors-token-out-of-the-file}

O ficheiro de definições geridas tem de poder ser lido por todas as contas que usam o computador. Por isso, um token escrito nele, por exemplo em `OTEL_EXPORTER_OTLP_HEADERS`, pode ser lido por todas as contas locais.
Use antes `otelHeadersHelper`: um comando que mostra um objeto JSON de cabeçalhos, como `{"Authorization": "Bearer …"}`.
O Infinitary executa-o como o Claude Code, no primeiro envio e novamente a cada 29 minutos, por isso pode fornecer um token de curta duração.
Faça com que o comando obtenha o token num sítio que só as contas certas possam ler, como o seu serviço de gestão de dispositivos ou o certificado do próprio computador, e não num ficheiro que todas as contas possam ler.
O Claude Code só usa os cabeçalhos do comando com `http/protobuf` e `http/json`, por isso mantenha o protocolo dos exemplos se usar um comando destes.

### O que chega {#what-arrives}

Todos os registos trazem `infinitary.computer` (`home` no computador onde está o imediato, `work` num que executa as suas tarefas), o nome do computador como `host.name`, a conta em que o Infinitary é executado como `user.name` e, quando existe, o e-mail de início de sessão da pessoa no Claude Code como `user.email`.

- **Utilização**: as métricas `claude_code.cost.usage` e `claude_code.token.usage` e um registo de log `claude_code.api_request` para cada pedido de IA, cada um com o seu `provider`, tal como o Claude Code dá nome aos seus.
- **Erros**: um registo de log `infinitary.error` para cada passo falhado do imediato ou de um tripulante, cada tarefa que termina em falha e cada falha grave dos processos do próprio Infinitary. Traz `error.source`, `error.kind`, a função, o fornecedor e o modelo.
  Com `OTEL_LOG_TOOL_DETAILS` ativada, acrescenta a `message` do erro, com as chaves ocultas e cortada aos 1000 caracteres.
- **Sinal de vida**: a métrica `infinitary.heartbeat` a cada 5 minutos, e `infinitary.report.waiting` (“Detetar um computador que deixa de enviar relatórios”, abaixo).
- **Eventos de auditoria**: os registos de log indicados abaixo.

### Os eventos de auditoria {#the-audit-events}

Cada evento de auditoria é um registo de log cujo corpo é o seu nome, como os eventos do próprio Claude Code, com `event.name` e `event.timestamp`.
Cada um traz também:

| Campo | Contém |
| --- | --- |
| `infinitary.audit.id` | Um id por evento, igual em todos os coletores a que chega, para que uma repetição possa ser descartada. |
| `infinitary.task.id`, `infinitary.task.key` | A tarefa a que pertence. |
| `infinitary.role` | `firstmate` ou `crewmate`. |
| `infinitary.harness` | `pi`, `claude` ou `antigravity`. |

Os eventos e os seus campos próprios, e o que `OTEL_LOG_TOOL_DETAILS` acrescenta a cada um:

- `infinitary.browser.page`: cada página que o navegador da tripulação abriu ou que lhe foi recusada.
  Traz o site como `url.domain`, `browser.outcome` (`opened` ou `refused`) e, no caso de uma recusa, o motivo como `browser.refusal`.
  O interruptor acrescenta o endereço completo como `url.full`.
- `infinitary.browser.download`: cada descarga, uma vez no início e outra no fim (`download.phase`).
  Traz `url.domain`, `file.size`, `download.outcome` (`completed`, `cancelled`, `interrupted` ou `not-saved`) e, no fim de uma que se conclua, o SHA-256 do ficheiro como `file.hash.sha256`.
  O interruptor acrescenta `url.full` e o nome do ficheiro como `file.name`.
- `infinitary.integration.call`: cada pedido de integração.
  Traz `integration.kind`, `integration.connection`, `integration.action`, `integration.effect` (`reads`, `changes` ou `sends`), `integration.caller`, o sim que permitiu o pedido como `integration.approval`, e `integration.outcome` (`ran`, `refused`, `unknown` ou `asked`).
  O interruptor acrescenta os dados de entrada do pedido como `integration.input`, cortados aos 2000 caracteres.
- `claude_code.tool_result` com `tool_name` `Bash`: cada comando de shell que o imediato ou um tripulante pediu, tal como o Claude Code envia os seus.
  Traz `tool_use_id`, `success`, `duration_ms`, `tool_parameters` com o nome do programa como `bash_command` e, quando é conhecido, o código de saída como `infinitary.shell.exit_code`.
  O interruptor acrescenta o comando completo e a sua descrição a `tool_parameters` como `full_command` e `description`, o mesmo como `tool_input`, e a pasta relativa ao projeto como `infinitary.shell.folder`. O comando é cortado aos 2000 caracteres.
- `infinitary.shell.job_end`: um comando que continuou a ser executado em segundo plano, quando termina.
  Traz `tool_use_id`, `infinitary.shell.job_id`, `infinitary.shell.exit_code`, `success` e `duration_ms`.

As chaves, os tokens e as palavras-passe que o Infinitary reconhece são ocultados antes de qualquer corte, e o nome de utilizador e a palavra-passe de um endereço são descartados.
Uma sessão no Claude não envia nenhum `claude_code.tool_result` do Infinitary: o cliente do próprio Claude Code envia um para cada um dos seus comandos, segundo a mesma `OTEL_LOG_TOOL_DETAILS`.

### Encaminhar os eventos de auditoria para o seu SIEM {#forward-audit-events-to-your-siem}

O seu coletor pode enviar os eventos de auditoria para o seu SIEM, pelos nomes, e tudo o resto para o seu backend de observabilidade.
Este [exemplo do OpenTelemetry Collector](/policy/otel-collector.yaml) (`otel-collector.yaml`), para a distribuição contrib do coletor, faz isso:

```yaml
processors:
  filter/audit-events:
    error_mode: ignore
    logs:
      log_record:
        - >-
          not (body == "infinitary.browser.page"
          or body == "infinitary.browser.download"
          or body == "infinitary.integration.call"
          or body == "claude_code.tool_result"
          or body == "infinitary.shell.job_end")

service:
  pipelines:
    logs/siem:
      receivers: [otlp]
      processors: [filter/audit-events, batch]
      exporters: [otlphttp/siem]
```

O filtro mantém só os eventos de auditoria no pipeline do SIEM, enquanto os outros pipelines continuam a receber todos os registos.
`claude_code.tool_result` também traz as outras ferramentas que o cliente do próprio Claude Code comunica. Para manter só os comandos de shell, escreva essa linha como `or (body == "claude_code.tool_result" and attributes["tool_name"] == "Bash")`.
Substitua os endereços do exemplo pelos seus e defina `SIEM_TOKEN` onde o coletor é executado.

### Detetar um computador que deixa de enviar relatórios {#notice-a-computer-that-stops-reporting}

Cada computador envia `infinitary.heartbeat` quando o Infinitary arranca e, depois disso, a cada 5 minutos. Leva `host.name`, `user.name`, a versão como `infinitary.version`, um resumo criptográfico da política que lê como `infinitary.policy.digest` e as partes que a política desativa como `infinitary.policy.on`.
Crie um alerta para um computador cujo sinal de vida pare durante mais tempo do que espera que um computador esteja em suspensão ou desligado. Crie outro para um resumo diferente do resto do seu grupo, que revela uma política que alguém alterou ou removeu.

Quando não é possível alcançar o seu coletor, o Infinitary guarda no computador o que enviaria, até 7 dias ou 100 MB, e envia-o assim que o coletor responder. Depois envia um `infinitary.error` com `error.kind` `report_dropped`, que conta o que teve de descartar.
`infinitary.report.waiting` conta os lotes à espera, por isso uma lacuna seguida de uma rajada indica uma falha de serviço, e não um computador que ficou em silêncio.
Depois de um minuto de envios falhados, Definições → **Utilização** avisa a pessoa de que os relatórios não estão a chegar ao seu coletor.

### O que o registo de auditoria deixa de fora {#what-the-audit-log-leaves-out}

- Os processos filhos de um comando, como os que um script inicia: o registo inclui cada comando que o imediato ou um tripulante pediu.
- Tudo o que a pessoa faça enquanto controla o navegador da tripulação, como iniciar sessão num site.
- Pedidos, respostas e títulos de tarefas. O cliente do próprio Claude Code segue `OTEL_LOG_USER_PROMPTS`, como habitualmente.
- Um computador cujas definições geridas usem `policyHelper`, e um cujas definições geridas não enviem logs.
- Uma moldura dentro de uma página, e uma passagem para `about:blank`.
- Um pedido de integração recusado antes de ser verificado, como um para uma ligação que não existe.
- O fim de um comando em segundo plano que é parado quando a sua tarefa termina.
- Os usos dos Segredos e os merges: os Segredos mantêm o seu próprio histórico de usos.

## O Infinitary é o seu próprio harness {#infinitary-is-its-own-harness}

O Infinitary é o harness em que o imediato e a tripulação são executados.
Executa modelos através de outros programas (o Pi, dentro do Infinitary, e os programas Claude Code e Antigravity que a pessoa instalou), mas não entrega a tripulação à política própria de cada programa.
As regras da tripulação definem-se num só sítio, a política desta página, e as mesmas regras aplicam-se seja qual for o modelo ou fornecedor em que uma tarefa é executada.

### Transpor uma política do Claude Code ou do Codex {#carry-over-a-claude-code-or-codex-policy}

Cada controlo abaixo equivale à definição do Claude Code ou do Codex indicada junto dele, por isso pode voltar a escrever aqui uma política existente.

- **Onde se definem as regras**
  - Infinitary: a política desta página, como perfil de configuração do Mac, Política de Grupo do Windows, ficheiro de política ou endereço da política.
  - Claude Code: definições geridas, como `managed-settings.json`, um perfil de gestão de dispositivos, o registo do Windows ou definições geridas pelo servidor.
  - Codex: `requirements.toml` e configuração gerida.
- **Como os locais se combinam**
  - Infinitary: prevalece o valor mais restritivo de todos os locais, e um local que não possa ser lido conta como o mais restritivo.
  - Claude Code: o nível gerido está acima de todos os outros níveis de definições.
  - Codex: os requisitos limitam o que a configuração pode escolher.
- **Que modos de aprovação são permitidos**
  - Infinitary: `allowedApprovalModes`.
  - Claude Code: `permissions.disableBypassPermissionsMode` e `permissions.disableAutoMode`.
  - Codex: `allowed_approval_policies` e `allowed_approvals_reviewers`.
- **Quando a tripulação pergunta a uma pessoa**
  - Infinitary: **Ações da tripulação**, com **Acesso total**, **Revisão automática** ou **Perguntar primeiro**, um cartão para tudo o que seja sensível ou dispendioso, e o clique de uma pessoa para cada merge.
  - Claude Code: modos de permissão (`defaultMode`) e regras `ask`.
  - Codex: `approval_policy`.
- **As regras do revisor automático**
  - Infinitary: `autoReview`.
  - Claude Code: `autoMode`, com as mesmas quatro listas.
  - Codex: `guardian_policy_config` da Auto-review.
- **Cada ação que um tripulante faz**
  - Infinitary: uma verificação antes de cada ação em todos os modelos. As leituras e edições dentro da cópia do próprio tripulante são executadas, e o modo de aprovação decide o resto.
  - Claude Code: hooks `PreToolUse` e regras de permissão (`permissions.allow`, `ask` e `deny`).
  - Codex: a política de aprovação e a sandbox.
- **Hooks que verificam cada ação**
  - Infinitary: `hooks`, no formato do Claude Code, e `allowManagedHooksOnly`, em todos os modelos.
  - Claude Code: `hooks` e `allowManagedHooksOnly` nas definições geridas.
  - Codex: sem equivalente.
- **Em que pode a tripulação mexer**
  - Infinitary: cada tripulante trabalha na sua própria cópia do projeto, e o Infinitary não tem uma sandbox própria.
  - Claude Code: `sandbox` e regras de permissão.
  - Codex: `allowed_permission_profiles` ou `allowed_sandbox_modes`.
- **Que ferramentas externas são alcançadas**
  - Infinitary: integrações, com cada ação permitida sempre, para uma tarefa ou uma vez, ou perguntada de cada vez.
  - Claude Code: `allowedMcpServers` e `deniedMcpServers`.
  - Codex: `mcp_servers`.
- **O navegador da tripulação e as ligações de outros dispositivos**
  - Infinitary: `disableBrowser` e `disableRemoteAccess`.
  - Claude Code e Codex: sem equivalente.
- **Que modelo é executado**
  - Infinitary: as contas que a pessoa liga, e os modelos que o Infinitary escolhe entre elas.
  - Claude Code: `model` e `availableModels`.
  - Codex: `model`.
- **Registos de utilização para a sua empresa**
  - Infinitary: uma configuração de relatórios do Claude Code nas definições geridas continua a enviar relatórios, e `disableUsageConnection` desativa os próprios da pessoa.
  - Claude Code: as chaves de relatórios em `env` e `otelHeadersHelper`.
  - Codex: `otel`.

Os requisitos do Codex não são lidos: um modelo do Codex é executado dentro do Infinitary, através do Pi, onde a política desta página é a única.
Volte a escrever aqui uma política existente do Codex; até o fazer, um modelo do Codex segue só a política desta página.

### O que o Claude Code e o Antigravity continuam a impor {#what-claude-code-and-antigravity-still-enforce}

Dois dos programas através dos quais o Infinitary executa modelos são programas completos com uma política de empresa própria, que impõem em todas as sessões, peça o Infinitary o que pedir.
Um modelo em qualquer um deles responde a duas políticas, a desta página e a do seu programa; um modelo através do Pi responde só à desta página.

- O **Claude Code** lê as suas definições geridas em todas as sessões: as regras `deny` e `ask`, os hooks, a sandbox, as listas de servidores MCP, as regras `autoMode` do modo automático e os modos de permissão que aceita.
  O Infinitary só lhe pede um modo que essas definições permitam: a dispensa de permissões, quando permitida; se não, o modo automático; se não, o modo de perguntar primeiro. Neste último, todas as ações, exceto uma leitura ou uma edição dentro da cópia do próprio tripulante, esperam pelo sim da pessoa num cartão.
  As definições geridas pelo servidor podem chegar ao Claude Code só depois de ele arrancar. Quando desativam a dispensa de permissões, o Claude Code de um tripulante passa para o modo que elas permitem e o tripulante continua a trabalhar.
  Uma ação que o Claude Code retenha à espera de uma pessoa só é executada depois do sim da pessoa num cartão.
  Quando a sua política do Claude Code força o modo automático, é o revisor do próprio Claude que decide cada ação, com as suas regras `autoReview` passadas como a definição `autoMode` dele. O revisor do Infinitary não é também consultado, por isso nunca se acumulam duas revisões.
  Definições → **Geral** indica uma política do Claude Code que desative a dispensa de permissões e diz em que modo trabalham os tripulantes Claude.
  Quando a sandbox dele não deixa sair nenhum comando (`allowUnsandboxedCommands` definida como `false`), os comandos de um tripulante não conseguem alcançar o Infinitary. Por isso, um tripulante Claude executa os comandos do próprio Infinitary através da ferramenta `mcp__infinitary__app_command` do Infinitary, e todos os outros comandos ficam na sandbox.
  O Infinitary executa esses comandos no seu próprio processo, fora da sandbox, como faz para todos os tripulantes, por isso as regras de rede e de ficheiros da sandbox não se lhes aplicam. O navegador da tripulação abre páginas dentro dos [seus próprios limites](#limit-what-the-crews-browser-opens), as integrações alcançam os seus serviços e o Infinitary lê os ficheiros que um comando indica, como o corpo de um cartão.
  O Infinitary recusa aí todos os comandos que o fariam iniciar um programa fora da sandbox.
  Um hook vê essas chamadas com o nome dessa ferramenta, e o Infinitary verifica cada uma como verifica uma ação em qualquer outro modelo, porque o revisor do Claude deixa ao Infinitary as ferramentas do próprio Infinitary.
  Quando a sua política também só aceita as suas próprias regras de permissão (`allowManagedPermissionRulesOnly`), o revisor do Claude decide também essas chamadas, e o revisor do Infinitary não é consultado.
- O **Antigravity** executa o seu próprio ciclo de agente, com a conta Google da pessoa e os termos da Google.
  Pergunta ao Infinitary antes de cada ação, e o Infinitary responde a cada uma com a mesma verificação de todos os outros modelos, com o seu próprio revisor em **Revisão automática**.
  Uma ação que o Antigravity recuse por iniciativa própria continua recusada.

O Infinitary nunca enfraquece a política de nenhum dos dois programas: não passa nenhuma definição que a enfraqueça e nunca executa de outra forma uma ação recusada.
