---
title: O que sai do seu computador
description: O que o Infinitary envia, para onde vai e o único interruptor que nos envia alguma coisa.
---

O Infinitary é executado no seu computador, com as subscrições que já tem.
Não precisa de nenhuma conta connosco, e o seu trabalho não passa por nós.
Esta página lista o que a app envia e para onde.

## O seu trabalho vai para o fornecedor que escolheu {#your-work-goes-to-the-provider-you-chose}

O seu imediato e a sua tripulação pensam através das subscrições de IA em que iniciou sessão.
As suas mensagens, e o que um tripulante lê do seu projeto para fazer a tarefa, vão para esse fornecedor através da sua subscrição.
Com o Claude, o Infinitary usa o Claude Code que instalou, com sessão iniciada na sua própria conta.
Com um fornecedor personalizado, tudo vai para o endereço que indicou.
Com o Amazon Bedrock enviado através do endereço da sua organização, tudo vai para esse endereço em vez da AWS.

Os seus inícios de sessão ficam no seu computador.

## O que o Claude Code envia por si próprio {#what-claude-code-sends-on-its-own}

No trabalho feito com o Claude, o próprio Claude Code também envia relatórios sobre como funciona, a menos que os desative: métricas de utilização para a Anthropic e para serviços de registo de outras empresas, e relatórios de erros para o serviço de deteção de erros de outra empresa.
Antes de o Claude ler uma página web, também envia à Anthropic o nome do site, para o comparar com uma lista de sites não seguros.
O que desativou no Claude Code continua desativado no Infinitary, quer o diga o seu ficheiro de definições, `~/.claude/settings.json`, quer a sua shell: `DISABLE_TELEMETRY`, `DISABLE_ERROR_REPORTING`, `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` e os outros interruptores que [a página do Claude Code sobre a utilização de dados](https://code.claude.com/docs/en/data-usage) lista.
Essa verificação de sites fica desativada quando o ficheiro define `skipWebFetchPreflight` como `true`.
Uma alteração no ficheiro aplica-se da próxima vez que o Claude iniciar, e uma na sua shell, da próxima vez que o Infinitary iniciar.
O ficheiro é o lugar mais seguro para um interruptor: o Infinitary pergunta à sua shell uma só vez, ao iniciar, e uma shell que demore mais de três segundos a responder pode deixar os interruptores dela de fora.
Cada computador que executa trabalho segue a escolha feita nesse computador.
O Infinitary continua a mostrar quanto custa o trabalho do Claude: o Claude Code comunica-o ao Infinitary no mesmo computador, e a mais lado nenhum.
Com `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` definido, o Claude Code também diz menos ao Infinitary: um modelo que a Anthropic só oferece à sua conta pode faltar nos seus modelos, e o seu plafond do Claude pode ficar por ler enquanto ninguém estiver no Mac.

Com o Antigravity, os seus tripulantes seguem a escolha de **Enable Telemetry** guardada com a sua conta Google.

## Pesquisas na web que a sua tripulação faz {#web-searches-your-crew-makes}

Quando um tripulante pesquisa na web, as palavras que pesquisa saem para uma fonte que permite em **Pesquisa na web**, em Definições → **Inteligência**. Com elas vai a sua chave de API, quando essa fonte é um serviço que adicionou.
Uma pesquisa com o Codex ou o Claude vai para a OpenAI ou a Anthropic através do seu plano.
Uma pesquisa com o **Exa Free** vai para a Exa, sem conta e sem nada seu além das palavras; a Exa pode guardá-las.
Uma pesquisa com um serviço que adicionou, **Brave Search** ou **Exa**, vai para esse serviço com a chave de API que lhe deu e é cobrada a essa chave.
Desative uma fonte, e nenhuma pesquisa vai para ela.
Veja [Pesquisa na web](/pt-pt/subscriptions-and-quota/#web-search).

## Imagens que a sua tripulação cria {#pictures-your-crew-makes}

Quando um tripulante cria uma imagem, saem o prompt e as imagens de referência que indica, para a OpenAI através do seu plano do Codex ou para a xAI através da sua subscrição do Grok, e a imagem volta.
Nada mais do seu projeto vai com eles.
Desative **Geração de imagens** em Definições → **Inteligência**, e nada sai.
Veja [Geração de imagens](/pt-pt/subscriptions-and-quota/#image-generation).

## Vídeos que a sua tripulação cria {#videos-your-crew-makes}

Quando um tripulante cria um vídeo, saem o prompt e a imagem inicial que indica, se houver, para a xAI através da sua subscrição do Grok, e o vídeo volta.
Nada mais do seu projeto vai com eles.
Desative **Geração de vídeos** em Definições → **Inteligência**, e nada sai.
Veja [Geração de vídeos](/pt-pt/subscriptions-and-quota/#video-generation).

## Código numa sandbox na nuvem {#code-in-a-cloud-sandbox}

Quando deixa as tarefas de um projeto, ou uma delas, serem executadas numa sandbox na nuvem, o código do projeto, os ficheiros da tarefa e os comandos vão para o fornecedor que permitiu: a E2B, a boat.dev ou a Agent37.
Vão para a sua própria conta lá, e só depois de o permitir para esse projeto.
Os seus inícios de sessão ficam no seu computador, e um segredo só entra numa sandbox para uma execução que permita.
Veja [Sandboxes na nuvem](/pt-pt/projects/#cloud-sandboxes).

## Os seus projetos vão para onde estão {#your-projects-go-where-they-live}

Um tripulante trabalha numa cópia de trabalho do seu projeto no seu computador.
Quando uma tarefa é proposta como pull request, é feito push do ramo dela para onde o seu projeto está, como o GitHub, o GitLab ou o Bitbucket, e o pull request é aberto lá.
Um projeto guardado apenas no computador onde está o seu imediato fica lá.

Quando um tripulante prepara uma cópia de trabalho ou faz a tarefa, pode ir buscar aquilo de que o seu projeto precisa, tal como faria à mão.

## Os seus outros computadores e o seu telemóvel {#your-other-computers-and-your-phone}

Os computadores e telemóveis que adiciona comunicam com o computador onde está o seu imediato.
Definições → **Dispositivos** diz como eles o encontram.
**Pela Internet** diz que o Infinitary só abre este computador à Internet enquanto **Permitir que qualquer dispositivo abra o seu endereço web** estiver ativado.
Está desativado até o ativar; enquanto estiver ativado, estranhos podem chegar a essa página, mas só entra um navegador que ligue com um código de utilização única.

Quando ativa as notificações num navegador emparelhado, o seu computador envia o título e as primeiras palavras de cada cartão novo ao serviço de notificações desse navegador, gerido pela Google, pela Mozilla, pela Microsoft ou pela Apple.
São encriptadas de ponta a ponta, por isso só esse navegador as consegue ler: o serviço sabe que chegou uma, mas nunca o que diz.

Os dados de início de sessão que escreve para outro computador vão para esse computador uma só vez.
O computador onde está o seu imediato não guarda nenhuma cópia.
Veja [Os seus outros computadores](/pt-pt/your-other-computers/).

## Um cartão que partilha como link {#a-card-you-share-as-a-link}

Quando prime **Criar link** ou **Atualizar link** no painel de partilha de um cartão, esse cartão vai para o nosso serviço de partilha. Vai selado no seu computador com uma chave que faz parte do link, por isso não o podemos ler.
Leva apenas o que o painel lhe mostrou: o que ocultou continua oculto, e a conversa, a tarefa e os ficheiros anexados ficam no seu computador.
Os votos e as notas na página são selados da mesma forma, e o seu computador vai buscá-los e lê-os para os mostrar no cartão.
A imagem e o título que o painel mostra em **Pré-visualização em publicações e conversas** são a exceção: quem vir o link vê-os, e o nosso serviço de partilha pode lê-los enquanto responde a um pedido do link.
**Terminar link** apaga tudo isso.
Veja [Partilhar um cartão como link](/pt-pt/share-a-card/).

O menu **⋯** de um cartão também pode perguntar ao nosso serviço de partilha se aceita links de cartões, sem levar nada do cartão.
Nunca pergunta enquanto a política `disableCardSharing` de um administrador estiver ativa; veja [Gerir o Infinitary na sua organização](/pt-pt/manage-in-your-organization/).

## Integrações que liga {#integrations-you-connect}

Uma integração que liga em Definições → **Integrações**, como a do Google, é alcançada com o seu próprio início de sessão, que fica no computador em que o fez.
O seu imediato e a sua tripulação só a leem depois de a ligar.
Veja [Integrações](/pt-pt/integrations/).

## Modelos de decisão que ativa {#decision-models-you-turn-on}

Definições → **Inteligência** → **Decisões** pode deixar que um modelo ativado por si responda às perguntas de decisão do Infinitary, como o Jev, da TypeSafe, ou o Gemini Decision 1, da Google.
Cada um fica desativado até colar a sua própria chave e aceitar o respetivo ecrã de aprovação.
Uma pergunta pode incluir detalhes da tarefa, as suas respostas, partes próximas da conversa e código.
Vai do seu computador para o serviço do fabricante com a sua chave: o Jev para a TypeSafe, e o Gemini Decision 1 para a API Gemini da Google, em `generativelanguage.googleapis.com`.
A chave fica no seu computador, em [Segredos](/pt-pt/secrets/), e nem o seu imediato nem a sua tripulação a recebem.
O Infinitary só a envia ao serviço desse modelo, com cada pergunta, sem lhe perguntar: ativar o modelo com a sua chave foi o seu consentimento.
Com uma chave do nível gratuito do Google AI Studio, a Google pode usar o que é enviado para melhorar os seus produtos, e pode haver pessoas a lê-lo.
Os termos da Google para uma chave paga são diferentes.
Se o modelo não conseguir responder, respondem os seus próprios modelos.
Desative-o ou remova-o no mesmo lugar.

## Os relatórios de utilização da sua empresa {#your-companys-usage-reporting}

Se o seu ficheiro de definições do Claude Code ou a sua shell configurar relatórios de utilização para a sua empresa, como descreve o guia do Claude Code, o Infinitary envia para o mesmo sítio a utilização de todo o trabalho feito aqui.
O trabalho do Claude segue nos registos que o próprio Claude Code enviaria para lá.
O trabalho de todos os outros modelos segue com os mesmos nomes. Leva o modelo, o fornecedor, o nível de raciocínio, os tokens, o custo estimado, se foi o seu imediato ou um tripulante a fazê-lo e o tipo de trabalho. Leva também o `session.id` e o `prompt.id`, que agrupam os pedidos de uma resposta, e o e-mail do seu início de sessão do Claude Code, mas nunca as suas palavras, os títulos das tarefas ou os nomes dos projetos.
O modelo de uma API personalizada segue com o **Nome do fornecedor** que está em **Nome e preço** ou, se não houver, com `anthropic` ou `openai`, conforme o protocolo de API que usa.
Definições → **Utilização** diz para onde vai.
Se esse sítio recusar repetidamente a utilização da sua tripulação, ou não puder ser alcançado, é isso que essa linha diz.
Uma configuração que o administrador da sua empresa gere para todo o computador chega diretamente ao Claude Code, como sempre, e o Infinitary também envia para lá, da mesma forma, o trabalho de todos os outros modelos.
Isto aplica-se seja qual for a forma como a configuração envia a utilização: por HTTP, como JSON ou protobuf, ou por gRPC.
O Infinitary também envia para essa configuração cada passo falhado do trabalho do seu imediato e da sua tripulação, cada tarefa que termina em falha e cada vez que uma parte da app para inesperadamente. Vão com a tarefa, o modelo, o tipo de falha e o nome e a conta do computador.
As palavras do próprio erro só vão quando essa configuração envia detalhes das ferramentas, com as chaves ocultas.
Também envia para essa configuração cada página que o navegador da sua tripulação abre ou que lhe é recusada, cada ficheiro que descarrega, com o tamanho e o hash SHA-256, e cada pedido de integração, com o que o permitiu. Nunca o faz enquanto é o capitão a controlar o navegador.
O endereço completo de uma página, o nome de um ficheiro descarregado e os detalhes de um pedido só vão quando essa configuração envia detalhes das ferramentas, com as chaves ocultas; caso contrário, só vão o site e os nomes.
Envia ainda cada comando de shell que o seu imediato ou a sua tripulação pede, e como terminou, tal como o Claude Code envia os seus. O comando completo e a pasta em que foi executado só vão quando essa configuração envia detalhes das ferramentas, com as chaves ocultas; caso contrário, só vai o nome do programa.
De poucos em poucos minutos, envia também que a app está em execução, com o nome e a conta do computador, a versão e o que a política da sua organização desativa.
Se esse sítio não puder ser alcançado, o Infinitary guarda no computador, até 7 dias, o que enviaria, e Definições → **Utilização** di-lo.
Definições → **Geral** indica esse sítio em **Definido pela sua organização**, e cada um dos seus outros computadores envia os seus próprios erros para a configuração gerida nele.

## Os seus próprios relatórios de utilização {#your-own-usage-reporting}

Uma ligação de relatórios que adiciona em Definições → **Inteligência** envia a utilização da sua tripulação para a ferramenta de monitorização ou rastreio que indicar, como o Grafana, o Datadog ou o Langfuse, assim que a guardar.
Envia os mesmos registos: tempos, modelos, tokens e custo estimado, se foi o seu imediato ou um tripulante a fazer o trabalho e o tipo de trabalho, nunca títulos de tarefas nem nomes de projetos.
Quando **Que ferramenta lê os registos** é **Uma ferramenta que lê os relatórios do próprio Claude Code**, cada pedido leva também o nível de raciocínio e o `session.id` e o `prompt.id`, que agrupam os pedidos de uma resposta.
Cada registo leva também o e-mail do seu início de sessão do Claude Code, quando o computador onde está o seu imediato tem um, para que a ferramenta possa contar o seu trabalho por pessoa.
As suas palavras só vão também se ativar **Enviar também pedidos e respostas**: os pedidos que a sua tripulação recebe, as respostas dela e o que passa às ferramentas, com as chaves e palavras-passe que o Infinitary reconhece ocultadas primeiro.
A configuração de relatórios de uma empresa nunca recebe as suas palavras.
A ligação envia a cada dez minutos, e mais uma vez quando sai da app.
Envia por OTLP/HTTP, ou por OTLP/gRPC quando o escolhe em **Protocolo**.
Os cabeçalhos que a ferramenta pede, como um token, são guardados em Segredos e enviados só para esse endereço.
Definições → **Utilização** diz para onde vai, e Remover interrompe o envio.
Num computador que a sua organização gere, o administrador pode desativar isto: a linha passa a dizer **Desativado** e de onde vem a política, uma ligação guardada não envia nada, e só é oferecido **Remover**.

## O endereço da política da sua organização {#your-organizations-policy-address}

Num computador que a sua organização gere, o administrador pode disponibilizar a política a partir de um endereço próprio.
O Infinitary pede então a política a esse endereço quando inicia e volta a pedi-la com a frequência que o administrador definiu, de hora a hora se não tiver escolhido outra.
O pedido leva a versão da app e nada sobre si, o computador ou o seu trabalho.
O Infinitary só aplica uma política assinada com uma chave que o administrador definiu nesse computador. Guarda a última que aplicou, para que continue em vigor enquanto o endereço não puder ser alcançado.
Definições → **Geral** indica o endereço em **Definido pela sua organização**, com a hora a que respondeu pela última vez.
Os administradores configuram-no como descreve [Gerir o Infinitary na sua organização](/pt-pt/manage-in-your-organization/#serve-the-policy-from-your-own-address).

## Procura de atualizações {#update-checks}

O Infinitary procura uma versão mais recente de poucas em poucas horas, no sítio onde as suas versões são publicadas.
Essa procura não envia nenhum conteúdo seu nem nenhum ID.
A primeira de cada dia, e a primeira de cada mês, também diz que é a primeira, para que a Infinitary Labs possa contar quantos computadores usam o Infinitary.
Isto acontece seja qual for a posição do interruptor **Diagnóstico**, e uma cópia instalada com o Homebrew não o envia.
Só descarrega uma versão nova quando escolhe atualizar.
Se essa descarga for lenta ou se interromper, o Infinitary pode ir buscar o mesmo ficheiro ao GitHub, que vê então o endereço de Internet de onde vem o pedido, como qualquer site.
Também pode premir **Procurar atualizações**.
Veja [Atualizar e remover o Infinitary](/pt-pt/update-and-remove/).

## Painéis e manuais partilhados {#shared-panels-and-runbooks}

O Infinitary lê uma vez por dia a lista pública de painéis e manuais que as pessoas partilham, um único ficheiro no GitHub. Volta a lê-la quando abre **Comunidade** nas Definições ou pede para adicionar um.
O pedido indica a versão da lista que já tem, para que uma lista sem alterações não seja enviada outra vez.
Não leva nenhuma conta, nenhum ID e nenhuma contagem, nem nada sobre si, o seu trabalho ou o que procura.
O GitHub vê o endereço de Internet de onde vem, como qualquer site.
Quando abre um da lista ou pede para o adicionar, os ficheiros vêm do repositório público do autor no GitHub.
Mais dois ficheiros ao lado da lista, um com quantas vezes cada item foi adicionado e outro com o que cada manual contém, são lidos da mesma forma.
Na **Comunidade**, a imagem de um painel também vem do repositório do autor, à medida que se desloca até ele, e o segundo desses ficheiros também diz qual é a imagem certa.
Quando adiciona um com o **Diagnóstico** ativado, a Infinitary Labs fica a saber qual foi, pelo ID público e nada mais, para que o total dele possa ser mostrado a todos.
Nada é contado enquanto o **Diagnóstico** estiver desativado, e uma contagem que não chegue ao destino é descartada.
O cartão em que o adiciona diz quando vai ser contado.

## Ditado {#dictation}

O ditado transforma a sua voz em palavras no seu computador.
Da primeira vez que o usa, pergunta antes de descarregar, uma única vez, o modelo de fala.
Mesmo quando o seu imediato é executado noutro computador, o áudio não sai do computador para o qual fala.
Cada computador tem a sua própria tecla de ditado, o seu interruptor e o seu modelo de fala.

## Um cartão que usa a sua câmara ou o seu microfone {#a-card-that-uses-your-camera-or-microphone}

O que um cartão vê ou ouve através de uma câmara ou de um microfone que permitiu fica nesse computador ou telemóvel até premir algo no cartão.
Ao premir, pode enviar um pouco disso como parte da sua resposta, como uma pontuação, um movimento ou um instante de som.
Vai para o seu imediato ou para o tripulante que escreveu o cartão e, portanto, para o fornecedor através do qual pensam.
Veja [Um cartão que usa a sua câmara ou o seu microfone](/pt-pt/cards-and-decisions/#a-card-that-uses-your-camera-or-microphone).

## Chamadas com o seu imediato {#calls-with-your-first-mate}

Uma chamada envia a sua voz à medida que fala.
Durante uma chamada iniciada por si, vários dados vão para o modelo de voz em direto que escolheu, com o seu próprio início de sessão ou chave. São eles: o que diz; o título, as palavras e as opções do cartão à sua frente; o título, o título da tarefa e a chave da tarefa de cada um dos seus cartões abertos; e as respostas faladas do seu imediato. Vão para a xAI no Grok Voice, a Google no Gemini, a OpenAI no GPT-Live e no GPT-Realtime, a Amazon no Nova Sonic, ou o OpenRouter, que os passa à xAI.
O GPT-Live, que só conversa, não recebe a lista dos seus cartões abertos.
Escolher um modelo também faz uma breve chamada de teste, que envia palavras fixas, e não a sua voz.
**Ouvir**, nas definições da voz, também envia palavras fixas, e não a sua voz, e só da primeira vez para cada voz e ritmo.
Nada é enviado até aceitar o ecrã de aprovação desse fornecedor em Definições → **Inteligência** → **Voz em direto**.
Uma chamada a partir do seu telemóvel ou tablet envia a sua voz para o seu computador pela mesma ligação que o resto do trabalho ([Os seus outros computadores e o seu telemóvel](#your-other-computers-and-your-phone)), e o seu computador reencaminha-a.
O Infinitary guarda como texto, no seu computador, as palavras ouvidas e ditas, e nunca guarda o som.
Nas versões alfa, guarda também, durante uma semana, uma nota sobre os primeiros 20 segundos de cada chamada, para descobrir porque é que uma chamada começa cortada. A nota diz o volume de cada décimo de segundo, quando falou cada lado e com quantas palavras, mas nunca as palavras nem o som.
Uma chave do Gemini fica no seu computador, em [Segredos](/pt-pt/secrets/), e o Infinitary só a envia à Google, para listar os modelos em direto e abrir cada chamada.
Uma chave da OpenAI que adicione em Voz em direto também fica lá, e só vai para a OpenAI, para a verificar e para abrir cada chamada.

## Diagnóstico, o único interruptor que nos envia algo {#diagnostics-the-one-switch-that-sends-to-us}

Definições → **Geral** → **Partilha** tem o interruptor **Diagnóstico**.
É o único interruptor que nos envia alguma coisa. Sem ele, só nos chegam: o aviso de primeira procura de atualizações do dia e do mês, descrito acima e também em **Partilha**; a pergunta do menu de um cartão sobre se os links de cartões estão disponíveis e um cartão que partilha como link (acima); e uma denúncia que envia do seu telemóvel (abaixo).
Está ativado a menos que o desative, e nada na app depende dele.

Na primeira abertura, um aviso por baixo da caixa de mensagem diz o que envia, com **Desativar** e **OK**.
Nada é enviado até responder.

O Diagnóstico envia eventos de utilização anónimos:

- a abertura da app,
- uma resposta que o seu imediato termina ou em que falha, só com o tipo de falha,
- até onde chegou a configuração inicial,
- um cartão que partilha com **Criar link**, sem nada do cartão nem do link,
- e, a partir de um iPhone, iPad ou telemóvel Android que adicionou, a abertura da app, a sua configuração, uma mensagem enviada e um cartão respondido.

Um telemóvel Android também envia a versão do Android, como terminou a última execução da app, por exemplo normalmente ou com uma falha, e o nível de qualidade em que a cena da tripulação estabilizou: completo, leve ou mínimo.
Cada evento leva a versão da app e um ID de instalação aleatório.
O ID não está associado a nada sobre si nem sobre o seu computador, e é substituído sempre que o Diagnóstico é desativado e ativado novamente.
Nenhum texto escrito por si, nenhum nome e nenhum caminho são enviados: nunca uma conversa, código ou um cartão.
O seu telemóvel não envia nada por si próprio; é o seu computador que envia os eventos dele, com o mesmo interruptor.
O mesmo interruptor abrange a contagem do que é adicionado a partir da **Comunidade**; veja [Painéis e manuais partilhados](#shared-panels-and-runbooks).

Para ver exatamente o que seria enviado, abra **O que este computador enviaria** em **Partilha**.
Mostra o ID de instalação, o que está à espera de ser enviado, o que foi enviado e todos os eventos que o Diagnóstico pode enviar.
Desative **Diagnóstico**, e nada mais é registado nem enviado.
Num computador que a sua organização gere, o administrador pode desativar o Diagnóstico: a linha passa a dizer **Desativado** e de onde vem a política, em vez do interruptor, e nada é registado nem enviado.

## O feedback que envia {#feedback-you-send}

O feedback não é um dos interruptores de **Partilha**: é o capitão que o escreve, lê e envia.
Quando escreve `/feedback`, um tripulante redige uma issue para o projeto público do Infinitary no GitHub.
O seu clique em **Enviar feedback** publica-a, à vista de todos, com a sua própria conta do GitHub.

- A issue contém as palavras do tripulante e alguns factos sobre a app e os seus computadores, como versões, sistemas e tipos de fornecedor.
- Deixa de fora os seus nomes, pastas, projetos e inícios de sessão.
  O Infinitary recusa um rascunho que contenha um que conheça, um endereço de e-mail ou uma chave.
- Antes do seu clique, só uma coisa vai para o GitHub: uma pesquisa por issues parecidas, cujas palavras passam pela mesma verificação.

Veja [Obter ajuda](/pt-pt/get-help/#send-feedback-from-the-app).

## Um painel ou manual que partilha {#a-panel-or-runbook-you-share}

Uma partilha começa sempre por si: prima **Partilhar** num painel ou manual que fez, ou peça ao seu imediato.
Um só cartão mostra todos os ficheiros, a ficha e a conta do GitHub, e o seu clique em **Partilhar publicamente** publica-os para qualquer pessoa ler.

- Os ficheiros vão para um repositório público seu no GitHub, e um pull request adiciona-os à lista no projeto público do Infinitary.
- A sua conta do GitHub recebe também uma cópia desse projeto, de que o GitHub precisa para o pull request.
- O Infinitary trava uma partilha que contenha uma chave, um caminho para a sua pasta pessoal ou um dado pessoal que conheça, a menos que diga que esse dado é para ser público.
- Antes do seu clique, o Infinitary só lê do GitHub: a sua conta, o seu repositório com esse nome e as fichas que já lá estão.

## Uma denúncia que envia do seu telemóvel {#a-report-you-send-from-your-phone}

Num iPhone, iPad ou telemóvel Android, **Denunciar** diz à Infinitary Labs que um modelo escreveu algo ofensivo ou prejudicial.
Está na barra superior de um cartão e no menu que se abre com um toque longo na resposta do seu imediato.
Antes de premir **Enviar denúncia**, a folha lista exatamente o que vai:

- o motivo que escolhe: ofensivo ou de ódio, sexual, violento ou perigoso, ou outra coisa,
- se era um cartão ou uma resposta, e se foi o seu imediato ou um tripulante a escrever,
- o tipo de modelo que o escreveu, como o Claude, ou apenas que era uma ligação personalizada,
- o tipo do seu telemóvel e a versão da app.

As palavras em si, o seu trabalho, os seus nomes e o ID de instalação nunca vão.
O seu computador envia a denúncia uma vez, de forma privada, com um ID aleatório criado só para essa denúncia. Fá-lo seja qual for a posição do interruptor **Diagnóstico**, já que escolheu enviá-la.
Num computador que a sua organização gere, com o Diagnóstico desativado, nada é enviado, e a folha di-lo.
Uma denúncia enviada aparece entre o que foi enviado, em **O que este computador enviaria**.
Para nos contar mais, escreva `/feedback`.

## Segredos {#secrets}

Os valores que guarda em Definições → **Segredos** ficam no computador onde está o seu imediato.
Um valor que escreve em **Segredos** noutro dos seus computadores vai para o computador onde está o seu imediato uma só vez, encriptado na sua própria ligação a ele. O computador em que o escreveu não guarda nenhuma cópia.
Cada valor vai diretamente para os Segredos: o Infinitary nunca o volta a mostrar, e nem o imediato nem a tripulação o recebem.
Veja [Segredos](/pt-pt/secrets/).
