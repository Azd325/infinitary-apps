---
title: Subscrições e plafond
description: Como adicionar as suas subscrições de IA, ver quanto resta do plafond do seu plano e o que a sua tripulação faz quando ele se esgota.
---

O seu imediato e a sua tripulação trabalham através das subscrições de IA que já tem.
Faz a gestão delas nas Definições, em **Inteligência**, na lista **Subscrições de IA**.
Se tiver um computador que executa trabalho por si, a lista mostra um computador de cada vez: escolha o nome de um computador no topo da lista para ver as contas dele.
Um ponto a seguir ao nome de um computador quer dizer que uma conta de lá precisa que inicie sessão, ou que esse computador está fora de alcance.

## Adicionar uma subscrição {#add-a-subscription}

1. Abra as Definições e escolha **Inteligência**.
2. Ao fundo de **Subscrições de IA**, em **Adicionar conta**, escolha o seu fornecedor: Codex, Grok, Claude, Kimi Code, Copilot, OpenCode Go, OpenRouter ou Amazon Bedrock.
   Se faltar o Claude Code ou a CLI do Codex, escolha **Instalar** ao lado do fornecedor. Isso inicia uma tarefa que executa o instalador do próprio fornecedor no computador indicado, sem direitos de administrador.
3. Inicie sessão da forma que o fornecedor pedir.
   Uns abrem o seu navegador, outros mostram um código para introduzir no site deles e outros pedem uma chave, que cola ali.
4. Quando o início de sessão terminar, a nova conta aparece na lista.

Pode adicionar mais do que uma conta do mesmo fornecedor.
Nesse caso, o botão passa a dizer, por exemplo, **Adicionar outra conta Codex**.

Quando inicia sessão noutra conta aqui, a nova linha pergunta uma única vez onde a usar. Deixe **Todos os projetos** selecionado, ou escolha **Projetos escolhidos** e assinale os projetos que quer.

## Dar nome às suas contas {#name-your-accounts}

Cada conta tem um rótulo, para que possa distinguir uma conta pessoal de uma conta de trabalho.
Quando o início de sessão não dá um nome à conta, abre-se uma caixa para escrever um.
Para o mudar mais tarde, abra o menu da conta e escolha **Mudar o nome**.

Com uma conta do Claude é diferente.
Cada uma inicia sessão no seu navegador, através do próprio Claude Code, e fica numa pasta do Claude Code só dela. Essa pasta está na sua pasta pessoal, ao lado da do próprio Claude Code, por isso pode adicionar mais do que uma conta.
A linha da conta mostra quem tem sessão iniciada e o respetivo plano, e não tem **Mudar o nome**.
A linha diz também que início de sessão usa: um feito só para o Infinitary, ou o do Claude que o seu terminal usa.
Os limites de uma subscrição pressupõem uma utilização normal por uma só pessoa.
Cada uma tem de ser a sua própria subscrição do Claude, e não é possível adicionar duas vezes a mesma conta do Claude.
Uma conta do Claude adicionada antes desta alteração continua a usar o início de sessão do Claude do seu Terminal até iniciar sessão nela mais uma vez. Um cartão pede-lhe que o faça, e o início de sessão do seu Terminal fica como está.
A sua própria configuração do Claude Code, como as suas instruções, skills e plugins, continua a vir da sua pasta do Claude Code.

Quando uma conta do Claude esgota o plafond, as tarefas que a usam mudam automaticamente, entre respostas, para outra conta do Claude: a que tiver mais plafond disponível entre as que o projeto pode usar. Cada conversa continua lá.
Uma tarefa que ainda tenha um comando a executar em segundo plano fica na conta até o comando terminar ou até algo esperar pela tarefa, como uma mensagem sua, por isso pode ficar algum tempo numa conta esgotada.
Quando a mudança interrompe mesmo um comando, a cronologia da tarefa indica qual foi, e o tripulante fica a saber onde está o que o comando escreveu.
O seu imediato muda da mesma forma, mas só para uma conta definida para **Todos os projetos**, e a Atividade di-lo de cada vez; nada volta atrás quando o plafond da primeira conta renova.
Quando passa o seu imediato para outro fornecedor a partir de um cartão de pausa, um cartão propõe-lhe voltar assim que a conta original puder responder outra vez. Prima **Ficar em** para manter o fornecedor atual, e as próximas recuperações deixam de perguntar.
Se nenhuma conta que o projeto pode usar tiver plafond, o trabalho espera pela renovação.
Quando o seu imediato propõe, num cartão, mudar para outra conta o trabalho do Claude que está à espera, o cartão conta as tarefas paradas até à renovação. Conta à parte as tarefas sem nada em curso, que mudam com o mesmo clique.

Quando desliga uma conta do Claude, cada tarefa já iniciada mantém a conversa se outra conta do Claude nesse computador tiver plafond e puder servir o projeto.
Se isso interromper uma resposta, o Infinitary repete-a automaticamente na outra conta.

## Mais do que uma subscrição do Claude {#more-than-one-claude-subscription}

No computador onde o seu imediato está, adicione uma conta do Claude por cada subscrição do Claude que tiver. Cada uma inicia sessão numa pasta própria, como explicado acima, para que a sua tripulação as possa usar lado a lado.

Um computador que executa trabalho por si guarda as contas do Claude dele da mesma forma.
No separador desse computador, em **Definições → Inteligência**, prima **Claude** em **Adicionar conta**, abra o link e inicie sessão no Claude no seu navegador. Depois cole na caixa o código que o Claude mostra: é enviado para esse computador uma única vez.
Cada conta guarda ali o início de sessão numa pasta própria, por isso o início de sessão do Claude que um terminal desse computador usa fica como está.
Para adicionar ali outra subscrição do Claude, prima **Adicionar outra conta Claude** e inicie sessão da mesma forma.
O trabalho executado nesse computador usa as contas do Claude dele: primeiro a conta marcada com **Preferir para o trabalho da tripulação**, depois a que tiver mais plafond para gastar.
Também ali, uma conta preferida com 10% ou menos disponível dá lugar a outra com mais.
O trabalho nesse computador só usa as contas de lá cujo **Usar em** inclui o projeto.
Quando uma conta de lá esgota o plafond a meio de uma tarefa, as tarefas que a usam mudam automaticamente, entre respostas, para outra conta do Claude desse computador com plafond disponível e que o projeto possa usar. O trabalho continua nesse computador.
**Desligar** termina ali a sessão da pasta dessa conta.

Uma conta do Claude ligada ali antes desta alteração mantém o início de sessão do terminal, com **início de sessão do Claude:** e o nome desse computador por baixo do nome dela.
O seu imediato pede uma única vez, num cartão, que inicie sessão nela mais uma vez: prima **Iniciar sessão**, abra o link e cole o código, e a conta passa para uma pasta própria nesse computador.
O cartão indica a organização com que a conta iniciou sessão pela última vez, e volta a pedir se um início de sessão deixar a conta a usar o do terminal.
Se puser primeiro o cartão de lado, a conta mantém o seu próprio **Iniciar sessão** na linha dela nesse computador.
Consulte [Um computador que executa trabalho](/pt-pt/your-other-computers/#a-computer-that-runs-work).

Cada conta do Claude tem de ser uma subscrição sua.
Os termos da Anthropic não permitem partilhar um início de sessão, e os limites dos planos pressupõem uma utilização normal e individual.

## O seu plano Google AI através do Antigravity {#your-google-ai-plan-through-antigravity}

O Antigravity só executa os seus tripulantes, nunca o seu imediato.
O Infinitary executa o Antigravity CLI tal como a Google o distribui e entrega a cada tripulante uma tarefa inteira. É a utilização que os termos da Google e [a resposta da Google no registo de problemas do Antigravity CLI](https://github.com/google-antigravity/antigravity-cli/issues/2065) permitem.
O botão dele fica junto das subscrições com a marca **só tripulação**, e o seu imediato funciona com outra subscrição.
Se o seu imediato estava num modelo do Antigravity, o Infinitary passa-o para a escolha automática entre as suas outras subscrições na próxima vez que ele arrancar, e um cartão indica o novo modelo. Se não houver outra subscrição ligada, o primeiro ecrã pede-lhe que ligue uma.

Se o Antigravity CLI (`agy`) da Google estiver instalado no seu computador, **Adicionar conta** também oferece **Antigravity**. Assim, os seus tripulantes podem trabalhar com os modelos do seu plano Google AI, incluindo os modelos Claude.
O Infinitary executa o Antigravity CLI, que a Google instala separadamente da app e do IDE Antigravity.
Sem ele, o botão **Antigravity** aparece a cinzento com **instale primeiro o Antigravity CLI**, e o link **Instalar o Antigravity CLI** ao lado abre [a página de instalação da Google](https://antigravity.google/docs/getting-started/?tab=cli).
Num Mac com a app ou o IDE Antigravity mas sem o Antigravity CLI, basta parar o ponteiro sobre o botão para o ler.

Um computador emparelhado que executa trabalho também pode usar a sua própria instalação do Antigravity e o seu próprio início de sessão do Google.
Depois de atualizar os dois computadores, escolha **Antigravity** nas opções de **Adicionar conta** desse computador.
Antes de iniciar sessão, o Infinitary mostra o que dizem os termos da Google: permitem que outra app execute o Antigravity sem alterações, e só os seus tripulantes o usam. Se a Google decidir que uma utilização viola os termos, pode suspender o seu acesso ao Antigravity, decisão de que pode recorrer.
Quando o trabalho de um tripulante volta com a recusa de um fornecedor, como essa suspensão, o seu imediato passa a tarefa para outro fornecedor e suspende o uso dessa conta. Nenhum trabalho novo da tripulação começa nela, e o que já lá está fica à espera. Um cartão cita as palavras do fornecedor, e **Retomar o trabalho da tripulação lá**, nesse cartão, acaba com a suspensão. A conta em que o seu próprio imediato funciona nunca é suspensa desta forma.
O Infinitary usa a conta Google com que o Antigravity CLI tem sessão iniciada em cada computador e não guarda nenhum início de sessão próprio, por isso nunca vê a sua palavra-passe nem os seus tokens.
Se o Antigravity CLI ainda não tiver sessão iniciada, **Iniciar sessão com o Google** abre o início de sessão do próprio Antigravity CLI: abra o link do Google e cole o código nas Definições. No caso de um computador que executa trabalho, faça-o no computador onde o seu imediato está.
Cada computador liga uma conta do Antigravity, que tem de ser o seu próprio plano Google AI. A linha dela mostra o nível do seu plano e o nome que lhe der, nunca o seu endereço do Google.
Para usar outra conta Google, inicie sessão com ela no Antigravity CLI desse computador; o Infinitary acompanha a mudança.
Pare primeiro qualquer trabalho do Antigravity nesse computador, porque um Antigravity CLI em execução pode voltar a gravar a conta anterior.
Se tinha ligado mais do que uma conta do Antigravity num computador, o Infinitary mantém a que está ativa, remove as outras e apaga os inícios de sessão do Antigravity que tinha guardado. Um cartão avisa-o disso.
O Infinitary pergunta ao Antigravity que modelos o seu plano oferece logo depois de iniciar sessão, quando a app arranca, a cada poucas horas e quando abre **Inteligência** nas Definições. Não envia nenhuma mensagem, e assim um modelo que a Google acrescente ao seu plano aparece automaticamente.
Os modelos Orchestrator do Antigravity ficam de fora, porque são as definições do próprio Antigravity que escolhem o planeador, o executor e os níveis de raciocínio deles. O Infinitary não os pode escolher nem mostrar.
Os modelos Claude que o seu plano oferece começam em **Não usados**, em **Modelos**. Assim, a sua tripulação só gasta o plafond do Claude do seu plano depois de colocar um deles num nível.
No quadro **Modelos**, o menu de raciocínio de cada modelo do Antigravity lista os níveis que o Antigravity oferece para esse modelo, incluindo **Muito alto** e **Máximo**. Um modelo que não oferece nenhum mostra **O do modelo**.
O plafond é lido quando o Infinitary arranca e, depois, de cinco em cinco minutos, como o do Claude e o do Codex, e também quando abre **Inteligência** ou prime **Atualizar**.
Num Mac, essa leitura periódica precisa do Antigravity CLI 1.6.1 ou posterior; com uma versão mais antiga, só a leitura periódica não é feita.
A Google dá a cada grupo de modelos limites próprios: um semanal e, em alguns planos, um de cinco horas.
A linha mostra um medidor para cada limite, com os modelos Gemini separados dos modelos Claude e GPT.
Quando um grupo se esgota, só os tripulantes com modelos desse grupo ficam em pausa até à renovação, e o outro grupo continua a trabalhar.

## Ver o plafond do seu plano {#read-your-plans-allowance}

<img class="picture-dark" src="/pictures/subscriptions-dark.webp" alt="Definições, secção Inteligência: duas contas em Subscrições de IA, Codex e Claude, cada uma com um medidor da sessão e um medidor semanal, e uma reposição guardada na conta Codex; depois, os botões Adicionar conta, a linha Ficheiro de ligações e Modelo do imediato." width="1048" height="524" />
<img class="picture-light" src="/pictures/subscriptions-light.webp" alt="Definições, secção Inteligência: duas contas em Subscrições de IA, Codex e Claude, cada uma com um medidor da sessão e um medidor semanal, e uma reposição guardada na conta Codex; depois, os botões Adicionar conta, a linha Ficheiro de ligações e Modelo do imediato." width="1048" height="524" />

Cada conta mostra um pequeno medidor por cada plafond que o fornecedor tem, como o de uma sessão e o de uma semana.
O número é o que resta.
Pare o ponteiro sobre um medidor para ver quando renova.

- A barra fica âmbar quando vai adiantado em relação ao relógio, ou seja, quando gasta mais depressa do que um ritmo constante que durasse até à renovação.
- O número fica âmbar abaixo de metade e vermelho abaixo de um quinto.
- Ao lado dos medidores, uma expressão resume a conta: **no ritmo**, **esgota em** um certo tempo ou **esgotado**.
- **há 3 h** quer dizer que a última leitura é antiga, por isso os números aparecem esbatidos.
  Uma leitura do Claude continua desatualizada enquanto o Claude recusar o início de sessão guardado ou pedir ao Infinitary que espere, porque nesse período o Infinitary deixa de a fazer.
  Volta a ser feita quando o início de sessão muda ou há trabalho em execução nessa conta, depois da espera pedida pelo Claude, ou quando prime **Atualizar**.
  Enquanto o Claude recusa o início de sessão, o Infinitary também pede ao Claude Code que o renove de 30 em 30 minutos, e volta a ler assim que isso acontece.
- Um traço quer dizer que esse plafond não foi lido.
- Uma conta Codex que tenha [reposições guardadas](#saved-codex-resets) diz quantas, por baixo dos medidores.

**Atualizar**, no topo da lista, volta a ler todos os plafonds.
O Infinitary não lê o plafond do OpenRouter, nem de uma API personalizada sem leitor de plafond, e a linha di-lo.
O Amazon Bedrock é cobrado conforme a utilização na sua conta da AWS.
O OpenRouter, o Amazon Bedrock e cada API personalizada sem leitor de plafond mostram quanto gastaram neste mês. É uma estimativa do Infinitary, feita a partir do trabalho que registou em qualquer um dos seus computadores.
A linha conta as respostas que não tinham preço ou não indicaram tokens, e nunca as considera gratuitas.
Quando um modelo de uma API personalizada não tem preço, a linha indica-o, e **Adicionar preços** abre **Nome e preço** desse modelo em **Editar**.
A estimativa é uma referência, não uma fatura: o que conta é a fatura do seu fornecedor.

### Acesso ao Claude Code através de um hub {#claude-code-access-through-a-hub}

Quando as definições do Claude Code da sua empresa lhe dão acesso através de um hub próprio, a linha **Claude Code access** não consegue ler esse plafond por si só.
Escolha **Leitor de plafond** no menu da linha, ou procure **Definir um leitor de plafond**, e escreva um comando que pergunte ao seu hub quanto resta.
**Verificar agora** executa-o uma vez e mostra o que leu.
**Guardar** mostra primeiro o comando inteiro, e só **Executar e guardar** o define.
A partir daí, o Infinitary executa-o de cinco em cinco minutos e quando prime **Atualizar**, a partir da sua pasta pessoal no computador que guarda a conta, e para-o ao fim de um minuto.
A linha mostra o que o leitor leu, há quanto tempo foi a leitura e uma etiqueta **Leitor**.
Quando o hub recusa trabalho, o Infinitary executa logo o leitor, e um plafond lido a 0% põe a conta em pausa até esse plafond renovar.

O comando devolve uma leitura em JSON:

```json
{"windows":[{"id":"seven_day","left_percent":62,"resets_at":"2026-12-07T17:00:00Z","window_seconds":604800}],"plan":"optional"}
```

Cada janela precisa de um `id` e de um `left_percent` de 0 a 100; `resets_at`, `window_seconds` e `label` são opcionais.
Os ids `five_hour`, `seven_day`, `seven_day_opus`, `seven_day_sonnet` e `monthly` mantêm o significado habitual, e qualquer outro id conta para a conta inteira.
Quando o comando falha ou devolve outra coisa, a linha mantém a última leitura e há quanto tempo foi feita, nunca um zero.

### Claude Code atrás de um proxy da empresa {#claude-code-behind-a-company-proxy}

Quando o seu próprio ficheiro de definições do Claude Code, `~/.claude/settings.json`, define um proxy ou uma autoridade de certificação em `env`, o trabalho que o Infinitary executa com o Claude também os usa.
O Infinitary lê `HTTPS_PROXY`, `HTTP_PROXY`, `NO_PROXY` e `NODE_EXTRA_CA_CERTS`, e uma alteração aplica-se da próxima vez que o Claude arrancar.
Cada computador que executa trabalho usa o ficheiro de definições desse computador.
Os pedidos do próprio Infinitary, como algumas leituras do plafond, não passam por este proxy.

## Amazon Bedrock através da sua organização {#amazon-bedrock-through-your-organization}

Quando adiciona o Amazon Bedrock, o Infinitary pergunta para onde devem ir os pedidos: **Diretamente para a AWS** ou **O endereço da minha organização**.
Escreva o endereço da sua organização, e o Infinitary mostra o host e a rede em que está: o computador onde o seu imediato está, a rede da sua organização ou a internet pública.
Prima **Enviar os pedidos para lá** para o aprovar.
A partir daí, os pedidos só vão para esse endereço, só enquanto o nome dele continuar a apontar para essa rede e só quando o certificado for um em que o seu computador confia.
Os pedidos do Amazon Bedrock, incluindo os enviados diretamente para a AWS, já não passam por um proxy definido no ambiente do seu computador.
Se for o endereço da sua organização a assinar os pedidos, escolha **Sem chave: o endereço da minha organização assina os pedidos** em vez de um perfil ou de uma chave.
Quando o Claude Code no seu computador já usa o Amazon Bedrock, o início de sessão começa com o endereço, a região e o perfil já preenchidos, e diz de onde vieram.
Depois, a linha da conta diz através de que endereço os pedidos são enviados, com **enviado através de**.

## Escolher que conta faz o quê {#choose-which-account-does-what}

Abra o menu de uma conta, os três pontos na linha dela, para encontrar estas opções.
Primeiro vêm as definições da conta, cada uma com um interruptor que mostra se está ativada; escolher uma ativa-a ou desativa-a e deixa o menu aberto.

- **Preferir para o trabalho da tripulação** faz com que a sua tripulação use primeiro esta conta.
  Quando lhe restam 10% ou menos e outra conta da sua tripulação com o mesmo fornecedor tem mais, o novo trabalho da tripulação usa a outra, e a Atividade di-lo uma vez.
  Um ✱ assinala-a.
- **Pausada** impede que comece trabalho novo nesta conta enquanto o interruptor estiver ativado.
  Um tripulante que já esteja a trabalhar nela para no próximo ponto seguro e continua assim que desativar o interruptor.
  O seu imediato termina a resposta que está a dar e não começa mais nenhuma nela.
- **Usar em** define que projetos podem usar esta conta: **Todos os projetos**, a predefinição, ou **Projetos escolhidos**, assinalados numa lista que se abre por baixo da linha.
  Uma conta limitada mostra quantos são, por exemplo **2 projetos**.
  Pesquise pelo nome ou pela chave de um projeto, ou use **Escolher todos os mostrados**.
- **Desligar** remove a conta do Infinitary.

O trabalho de um projeto só usa contas definidas para **Todos os projetos** ou que o incluam, tanto no computador onde o seu imediato está como nos seus outros computadores.
O trabalho que não pertence a nenhum projeto, como a conversa do seu próprio imediato, só usa contas definidas para **Todos os projetos**, e o seu imediato fica na conta que escolher para ele.
Quando nenhuma conta pode executar um projeto, o trabalho dele espera, e uma linha na sua Atividade diz qual é o projeto e onde autorizar uma conta.

Quando tem duas ou mais contas do fornecedor que o seu imediato usa, as Definições deixam-no escolher em qual delas o seu imediato responde.
Uma etiqueta **imediato** assinala essa conta.
O trabalho da tripulação usa essa conta em último lugar.
O trabalho novo da tripulação só a usa quando nenhuma outra conta desse fornecedor o pode fazer, ou enquanto todas as outras que o podem fazer têm 10% ou menos de plafond restante e ela tem mais de 15%.

## Modelos novos {#new-models}

Quando um fornecedor começa a oferecer um modelo novo a uma das suas contas, o modelo aparece em **Não usados**, em **Modelos**, e uma linha na sua Atividade di-lo.
O Infinitary verifica os modelos de cada conta quando arranca, mais ou menos de quatro em quatro horas, pouco depois de o seu plano mudar e quando abre **Inteligência**.
Uma verificação não envia nenhum prompt, por isso não gasta nada do seu plafond.
As ligações do Amazon Bedrock e de APIs personalizadas não são verificadas desta forma.
Para verificar uma conta de imediato, abra o menu **⋯** dela e escolha **Procurar novos modelos**.
Isso não gasta plafond, e a linha diz depois **Verificado agora mesmo** ou a razão por que não foi possível verificar.
A verificação faz-se mesmo enquanto o seu imediato ou a tripulação trabalham nessa conta. Só espera enquanto o início de sessão da conta está a ser atualizado, e depois volta a verificar automaticamente.
Numa conta do Antigravity, espera também que termine uma leitura periódica do plafond já iniciada pelo Infinitary, e só depois verifica.
Numa conta Codex ou Grok, indica também a data da lista de modelos que o Infinitary pode executar.
Numa conta Codex, indica a versão do Codex com que o Infinitary perguntou e os modelos que a sua conta oferece mas que o Infinitary ainda não pode executar. Indica também os que nunca funcionam com uma conta do ChatGPT, como o GPT-5.5.
Numa conta do Claude, indica a versão do Claude Code que respondeu.
Em qualquer conta, indica cada modelo que é novo no quadro **Modelos** e onde está, ou diz que não há modelos novos.
Uma conta com sessão iniciada noutro dos seus computadores que executam trabalho tem a mesma opção no separador desse computador, e a verificação é feita nesse computador.
Se o Infinitary desse computador for mais antigo, a opção diz-lhe que atualize primeiro o Infinitary lá.

Depois de mudar manualmente o nível de um modelo em **Modelos**, um modelo em **Não usados** nunca é escolhido automaticamente.
Quando nenhum modelo dos seus níveis está disponível, porque as respetivas contas estão em pausa, desligadas ou com a sessão terminada, o trabalho da tripulação e as revisões esperam e dizem porquê até um deles voltar, e as perguntas de decisão do Infinitary ficam sem resposta.
Um modelo que indique para uma tarefa é usado na mesma.

## Velocidade da tripulação {#crew-speed}

Os modelos do Codex e do Grok podem pôr a sua tripulação a trabalhar mais depressa, a um custo mais alto.
Em **Modelos**, escolha um modelo do Codex ou do Grok e depois a **Velocidade da tripulação**: **Padrão**, a predefinição, ou uma velocidade mais rápida.
Também pode pedir ao seu imediato que mude a velocidade de uma única tarefa.
O trabalho da tripulação e os resumos das suas conversas usam essa escolha; o seu imediato e as Decisões continuam em **Padrão**.

- **Codex** oferece **Fast** e **Ultrafast**. Fast gasta 2× os créditos comprados e, do plafond do seu plano, 2× no GPT-6.3 Astra e no GPT-6.2 ou 2,5× em modelos mais antigos. Ultrafast gasta 6× o plafond no GPT-6.2 ou 8× em modelos mais antigos, e 6× os créditos, ou 3× no GPT-6.2 até 28 de fevereiro de 2027.
- **Grok** oferece **Fast**, que pede ao Grok serviço prioritário no mesmo modelo. O Grok cobra-o a 2× a tarifa por token. Numa subscrição do Grok, pode gastar cerca de 6× os créditos semanais de **Padrão** no Grok 4.5 a 4.7, e 2× noutros modelos.

Cada resposta do Grok indica a velocidade com que foi dada, e o painel do modelo diz que velocidade o Grok usou mais recentemente no último dia.
As respostas do Codex não indicam a velocidade a que foram dadas, por isso a Atividade de uma tarefa só diz que a velocidade foi pedida e enviada.
Quando a velocidade escolhida não está disponível, a tarefa usa **Padrão** no mesmo modelo e na mesma conta, e diz porquê na sua Atividade.

## Raciocínio Persistent {#persistent-reasoning}

Alguns modelos GPT com um início de sessão do ChatGPT, como o GPT-6.3 Astra, oferecem **Persistent**, o nível de raciocínio da OpenAI acima de **Máximo**, para trabalho de longa duração.
Em **Modelos**, abra o menu de raciocínio desse modelo num nível e escolha **Persistent**, a seguir a **Máximo**, ou peça ao seu imediato que dê raciocínio Persistent a uma tarefa.
A escolha é só sua: o seu imediato nunca escolhe Persistent por iniciativa própria.

Uma tarefa em Persistent trabalha até 24 horas a contar da primeira resposta em Persistent, e cada resposta indica ao tripulante o prazo e a hora atual.
Depois do prazo, a tarefa continua em **Máximo**.
Com rigor Rápido, uma escolha de Persistent feita em **Modelos** é executada em **Máximo**, enquanto uma tarefa para a qual pediu Persistent o mantém.
Os resumos das conversas, o seu imediato e as Decisões ficam no nível que usam agora.
Quando a OpenAI recusa Persistent, ou a lista da sua conta deixa de o oferecer, a tarefa usa **Máximo** no mesmo modelo e na mesma conta, e diz porquê na sua Atividade.
Uma versão mais antiga do Infinitary, ou outro computador que ainda não foi atualizado, executa a escolha como **Máximo**.

## Modelos de decisão {#decision-models}

Definições → **Inteligência** → **Decisões** é onde escolhe o modelo que responde às perguntas de decisão do Infinitary, por exemplo, que tipo de trabalho é uma tarefa.
Todas as opções estão à vista. **Automático** é o modelo mais barato que tem colocado num nível, e **Um modelo específico** é um dos que lá colocou. **Jev**, da TypeSafe, e **Gemini Decision 1**, da Google, usam cada um a sua própria chave. Há ainda os modelos de decisão do **OpenRouter** e do **OpenCode Go**, com o número de modelos que cada um oferece.
Uma opção que ainda não pode usar diz do que precisa, como uma chave ou um início de sessão, e o botão dela começa esse passo.
Quando a opção que guardou ainda não pode responder, a linha no topo do grupo di-lo e indica que modelo responde até lá.
Consulte [O que sai do seu computador](/pt-pt/what-leaves-your-computer/#decision-models-you-turn-on) para saber o que é enviado a um modelo que ative.

## Quando um plafond se esgota {#when-an-allowance-runs-out}

A sua tripulação segue em frente sem precisar de si.
O trabalho novo vai para um modelo que ainda tenha plafond.
Se já não houver nenhum nesse nível, o trabalho da tripulação passa para um modelo mais fraco ou espera que o plafond renove.

O trabalho que já começou espera que o seu plafond renove, a não ser que o seu imediato lhe dê continuidade.
Ele compara o tempo que falta para a renovação com o trabalho em causa. Uma tarefa que teria de esperar dias pode continuar com outra conta ou com outro modelo do mesmo nível, nunca de um nível inferior. Já uma renovação dentro de minutos costuma valer a espera.
Uma revisão continua a evitar o fornecedor que fez o trabalho.
A tarefa mantém o ramo, os ficheiros e o registo, e a sua Atividade indica o plafond que se esgotou e quando renova.
Para ser o capitão a decidir, diga ao seu imediato que espere pelas renovações, ou que lhe pergunte primeiro.

Quando a conta do seu próprio imediato esgota o plafond, ele passa primeiro para outra conta do mesmo fornecedor que ainda o tenha.
Se não houver nenhuma, um cartão diz **O seu imediato esgotou o plafond**.
As suas palavras ficam à espera, e nada se perde.
No cartão pode escolher **Verificar o plafond novamente**, passar o seu imediato para outro fornecedor ou **Abrir Definições**.
Se uma nova verificação não encontrar nada de diferente, o cartão também propõe tentar outra vez o seu fornecedor, como em **Tentar o Claude novamente**. Serve para quando o seu imediato chega a esse fornecedor por outro início de sessão; se o plafond continuar esgotado, volta a ficar em pausa.

Alguns fornecedores podem continuar a responder com créditos que configure com eles.
Numa conta do Claude, do Codex ou do OpenCode Go, o menu tem **Continuar com créditos**.
A sua tripulação só gasta então créditos depois de esgotar todos os plafonds incluídos.
Enquanto estiver desativado, um tripulante numa conta com o plafond esgotado para no próximo ponto seguro, em vez de gastar créditos.
O Infinitary nunca compra créditos nem define o limite deles; isso faz-se no site do próprio fornecedor.
O OpenCode Go gasta o seu saldo do OpenCode, desde que **Use balance** esteja ativado em opencode.ai.
O OpenCode não diz se está ativado, por isso o Infinitary descobre-o pela resposta. Se estiver desativado, ou se o seu saldo ou orçamento se tiver esgotado, o OpenCode recusa e a sua tripulação deixa de usar essa conta até o plafond renovar.
Depois de mudar isso em opencode.ai, prima **Atualizar** em Definições → **Inteligência** para tentar novamente.

### Reposições guardadas do Codex {#saved-codex-resets}

O ChatGPT pode dar reposições guardadas a uma conta Codex.
Cada uma volta a encher um plafond antes de ele se renovar sozinho.
A linha da conta diz quantas tem e onde usar uma, como “1 reposição guardada use-a em chatgpt.com”.

Enquanto for possível usar uma, o menu da conta tem **Usar uma reposição guardada**.
O cartão que avisa que um plafond se esgotou também o diz, com o mesmo botão e um link para a página de utilização em chatgpt.com.
O Infinitary faz então com que o Codex do seu computador use a reposição que expira primeiro.
Para isso é preciso o Codex 0.143 ou posterior, e da primeira vez o Codex pede-lhe que inicie sessão nessa conta do ChatGPT.
Uma reposição usada não pode ser devolvida.
A Atividade diz o que aconteceu e quantas restam.

O Infinitary também as pode usar sem um clique.
Ative **Usar reposições guardadas automaticamente** no menu da conta, ou nesse cartão; está desativado até o fazer.
O Infinitary só usa então uma quando há trabalho à espera e nenhuma conta tem plafond, e só quando a espera pela renovação seria longa.
As contas com plafond disponível vêm sempre primeiro.
A Atividade avisa de cada vez que usa uma.

## Iniciar sessão outra vez {#sign-in-again}

Um início de sessão pode expirar.
Quando isso acontece, a linha da conta diz **inicie sessão novamente** e mostra um botão **Iniciar sessão**.
Escolha-o e inicie sessão como fez da primeira vez.
Isso renova a mesma conta, que mantém o rótulo e as escolhas.
O seu imediato também lho pede num cartão, que indica o computador quando a conta está noutro computador que executa trabalho.

## API personalizada {#custom-api}

Se a sua organização tiver um servidor de IA próprio, escolha **API personalizada** em **Adicionar conta**.
Dê-lhe um nome, o endereço do servidor, uma chave se for precisa e os modelos a usar.
**Obter do servidor** lista os modelos do servidor. Escreva em **Filtrar modelos** para reduzir a lista e prima um modelo para o adicionar, ou prima-o outra vez para o retirar. **Adicionar N apresentados** adiciona todos os modelos de chat que a lista mostra.
Cada modelo adicionado a partir da lista recebe os tamanhos de contexto e de saída que o servidor indica. Quando a lista de modelos não indica nenhum, como a de um servidor LiteLLM, o Infinitary também lê uma vez as informações de modelos do LiteLLM para obter os tamanhos; um tamanho escrito por si prevalece sempre.
Quando o servidor não indica tamanho nenhum, um modelo cujo perfil de raciocínio os tenha no catálogo oferece **Usar estes tamanhos**, que preenche os dois para que os possa mudar. Os limites do seu servidor podem ser mais baixos do que os do catálogo.
**Guardar** verifica cada modelo antes de a sua tripulação o poder usar.
Depois, escolha no quadro **Modelos** se a sua tripulação usa estes modelos.

### Os certificados da sua organização {#your-organizations-certificates}

Se o servidor da sua organização usar um certificado da própria autoridade de certificação, **Guardar** diz que não foi possível verificar o certificado do servidor e mostra **Certificados da organização**.
Escolha ali o ficheiro do certificado da AC da sua organização: um ficheiro `.pem`, `.crt` ou `.cer`, incluindo a forma binária que o Windows exporta.
O Infinitary lista cada certificado de AC do ficheiro e indica cada certificado que deixa de fora: o certificado próprio de um servidor, um expirado ou uma segunda cópia.
Assinale **Aprovo estes certificados só para esta ligação privada** e prima **Guardar**: só os certificados de AC da lista são guardados, e só esta ligação confia neles.
Se o ficheiro for recusado, a linha por baixo do campo diz porquê, por exemplo por haver uma chave privada no ficheiro ou por ser um pacote PKCS #7.

### Raciocínio no seu próprio servidor {#reasoning-on-your-own-server}

Quando nenhum **Perfil de raciocínio** servir para um modelo, deixe **Descobrir ao verificar** selecionado, para que Guardar procure uma definição que o servidor siga.
Guardar mantém uma definição depois de observar uma alteração no raciocínio do modelo e de verificar os níveis que a definição oferece. No caso dos níveis que o seu servidor lista, mantém-na depois de o servidor os aceitar, como se explica abaixo. Pode fazer até quatro pedidos curtos adicionais de descoberta por modelo, que um servidor pago pode cobrar.
Quando Guardar encontra uma definição, a linha do modelo diz **Segue o seu nível de raciocínio**, ou **Raciocínio ativo em todos os níveis** quando o servidor só tem um interruptor.
Quando a lista de modelos do seu servidor indica os níveis de raciocínio de um modelo, a linha dele diz **O servidor lista** e esses níveis. Guardar experimenta exatamente esses, incluindo **Muito alto** e **Máximo**, com dois pedidos curtos para cada um. O modelo passa então a oferecer só os níveis listados que o servidor aceitou; um nível que o servidor tenha recusado aparece na linha a seguir a **Não oferecido: o servidor recusou**.
Se nenhuma resposta mostrar que a definição altera o raciocínio do modelo, como num servidor que o esconde, o modelo oferece na mesma os níveis listados que o servidor aceitou. A linha dele diz **Nível enviado, raciocínio não apresentado**.
Escolha **Predefinição do modelo, nada é enviado** para saltar a descoberta. Se a escolher, ou se Guardar não encontrar nada, o Infinitary não envia nenhuma definição de raciocínio.
O quadro **Modelos** mostra então o raciocínio dele como **O do modelo**: o modelo raciocina, ou não, conforme o servidor decidir.
Se **Guardar** vir o modelo raciocinar mesmo assim, a linha dele mostra **Raciocina por iniciativa própria**.
Se o seu servidor recusar as definições que o **Perfil de raciocínio** de um modelo envia, mas responder sem elas, **Guardar** di-lo por baixo do raciocínio desse modelo e mantém o perfil que escolheu.
Prima ali **Descobrir ao verificar** para que Guardar procure antes uma definição que o servidor siga. A **Retenção da cache** passa então para **Nenhuma**, porque o pedido que teve resposta não enviou nenhuma definição de cache.

**Retenção da cache** só oferece as opções que o protocolo do modelo e o **Perfil de raciocínio** permitem, e uma linha por baixo diz porque é que as outras estão desativadas.
Quando um gateway serve modelos Claude através de Chat Completions, escolha **Curta**: o Claude só põe em cache o que um pedido marcar, e **Curta** envia essas marcas. A definição começa em **Nenhuma**.
**Guardar** verifica se o seu servidor aceita as marcas. Se as recusar, **Guardar** di-lo por baixo de **Retenção da cache**, e **Mudar para “Nenhuma”** desativa-as.
Em Responses, **Curta** e **Longa** precisam de um perfil que use cache aí, embora o servidor possa usar a cache por iniciativa própria. Em Chat Completions e Anthropic Messages, **Longa** precisa de um perfil com uma cache de uma hora. Se o perfil escolhido não tiver uma opção, di-lo.

### O plafond de uma API personalizada {#a-custom-apis-allowance}

Quando uma API personalizada se liga com **Ligar com → Comando de token**, também pode ter um **Leitor de plafond**. É um comando que pergunta ao servidor quanto plafond resta e o devolve no mesmo JSON que [um leitor de acesso ao Claude Code](#claude-code-access-through-a-hub).
O campo fica por baixo do comando de token, e **Ver o formato JSON** abre esse JSON.
**Guardar** mostra o leitor inteiro ao lado do comando de token e aprova os dois; se mudar só o leitor, nenhum modelo volta a ser verificado.
A partir daí, o Infinitary executa-o de cinco em cinco minutos, e a ligação mostra o que leu, há quanto tempo foi a leitura e uma etiqueta **Leitor**.
A sua tripulação passa a ponderar os modelos dessa ligação pelo plafond que resta, como faz com os de uma subscrição.
Quando o servidor recusa trabalho por excesso de pedidos, o Infinitary executa logo o leitor, e um plafond lido a 0% põe a ligação em pausa até esse plafond renovar.
Sem um leitor, o plafond da ligação continua desconhecido.

### Um orçamento de gastos {#a-spending-budget}

Em vez disso, o OpenRouter, o Amazon Bedrock e uma API personalizada sem leitor de plafond podem ter um orçamento de gastos: um valor em dólares americanos por dia, semana ou mês.
Defina-o no menu da conta, com **Orçamento de gastos**, no botão **Orçamento** ou em **Editar** de uma API personalizada, ou com **Definir um orçamento de gastos** na pesquisa de comandos.
Um dia começa à meia-noite, uma semana à segunda-feira e um mês no dia 1, na hora do computador onde o seu imediato está.
O Infinitary conta o que a conta gastou nesse período, a partir do preço de cada modelo e em qualquer um dos seus computadores. A sua tripulação pondera a conta como pondera o plafond de uma subscrição.
Enquanto os gastos estiverem abaixo de um ritmo constante até ao fim do período, a tripulação usa mais a conta; quando o ultrapassam, usa primeiro outras contas.
A resposta que esgota o orçamento para a conta: um tripulante que esteja a trabalhar nela para no próximo ponto seguro, e o trabalho dele espera até começar o dia, a semana ou o mês seguinte, ou até aumentar ou remover o orçamento.
O seu imediato termina a resposta que está a dar; depois, um cartão indica o orçamento e propõe aumentá-lo.
Com duas ou mais contas do OpenRouter ou do Amazon Bedrock, dê um orçamento a cada uma: enquanto não tiverem todas um, são ponderadas como se não tivessem orçamento.
Uma API personalizada precisa primeiro de um preço ou de **Grátis** em todos os modelos, e uma API personalizada em que todos os modelos sejam **Grátis** não tem nada para contar.
Quando houve respostas sem preço ou sem contagem de tokens, a linha diz que o valor é, no mínimo, o que mostra. Enquanto não houver nenhuma resposta com preço, a conta é ponderada como se não tivesse orçamento.
Um leitor de plafond, quando definido, prevalece sobre um orçamento.
**Why this model** e o cartão de um plafond esgotado indicam o orçamento.
Um limite que defina no próprio OpenRouter também funciona: quando se esgota, o trabalho da sua tripulação nessa conta para e espera, e o seu imediato di-lo.
O trabalho continua quando o limite se renovar ou quando o aumentar no OpenRouter, sem iniciar sessão outra vez.

### Ligações de um ficheiro {#connections-from-a-file}

Se já guarda as suas ligações num ficheiro no formato `models.json` do Pi, o Infinitary pode lê-las a partir dele.
Na linha **Ficheiro de ligações**, em **Subscrições de IA**, prima **Escolher ficheiro** e selecione o ficheiro.
O Infinitary limita-se a ler o ficheiro: nunca o altera, e nunca usa uma chave que lá esteja escrita.

Cada ligação que o ficheiro define aparece com as marcas **Do seu ficheiro** e **Ainda não aprovada**.
Prima **Aprovar** e escreva a chave que o computador onde o seu imediato está usa, bem como qualquer tamanho de modelo que falte no ficheiro. Depois prima **Guardar**, que verifica cada modelo.

A partir daí, o Infinitary acompanha o ficheiro.
Um nome ou um preço novo aplica-se logo, e um limite alterado faz com que esse modelo volte a ser verificado.
Um endereço, um protocolo ou um cabeçalho alterado põe a ligação em pausa até premir **Aprovar novamente**.
Uma ligação que deixe de estar no ficheiro fica em pausa, nunca é eliminada.
**Parar de ler** deixa de acompanhar o ficheiro, e as ligações que aprovou mantêm-se.

### Nos seus outros computadores {#on-your-other-computers}

Quando outro computador executa trabalho por si, a linha de uma ligação personalizada oferece **Usar**, com o nome desse computador.
Escreve a chave própria desse computador, e é ele que a guarda; o computador onde o seu imediato está não fica com nenhuma cópia.
Com essa chave, esse computador verifica o primeiro modelo que o computador do seu imediato já verificou. Depois aproveita as verificações deste para os outros modelos que constam da sua própria lista de modelos, e verifica ele mesmo qualquer outro.
As alterações posteriores à ligação também chegam lá.
Consulte [Os seus outros computadores](/pt-pt/your-other-computers/).

## Utilização {#usage}

Definições → **Utilização** mostra quanto usaram o seu imediato e a sua tripulação, em todos os projetos.
Abre em **$ estimados**; os botões ao lado de **Wrapped** mudam para **Tokens**.
Escolha um **Período** e o tipo de **Trabalho** a contar.
Os dólares estimados são uma referência de valor, não uma fatura.

**Custo por tarefa** mostra num gráfico quanto custa uma tarefa concluída, incluindo as revisões.
Cada ponto é a mediana das tarefas que terminaram nos sete dias anteriores, e a faixa contém a metade central delas.
Uma linha a subir quer dizer que as tarefas estão a exigir mais trabalho do que antes.
**Projetos** e **Tipos** limitam o gráfico ao trabalho que quer comparar.

**Tarefas recentes** lista o que cada tarefa usou.
Use **Ordenar** para mostrar primeiro as tarefas mais recentes ou as de custo estimado mais alto; **Ver mais** acrescenta dez tarefas de cada vez.

**Wrapped**, no canto superior direito de Utilização, desenha uma imagem do que a sua tripulação fez, para que a possa publicar.
Em dezembro, um botão **Wrapped** na barra superior também o abre, e o seu imediato pode propô-lo quando pedir para o ver.
Escolha um **Aspeto**, as **Cores** e um **Período**, e junte o seu nome se quiser.
Prima um número na imagem para o trocar por outro; **Repor números** volta a pôr os originais.
**Guardar imagem…** pergunta onde a guardar, a começar por Descargas, e **Copiar imagem** põe-na na área de transferência.
O Wrapped lembra-se das suas escolhas para a próxima vez.
A imagem é desenhada no seu computador, e nada é enviado.

Em **Inteligência**, **Perguntar antes de uma tarefa gastar mais de** define um valor.
Uma tarefa que o ultrapasse para num ponto seguro e pergunta-lhe num cartão antes de gastar mais.

## Pesquisa na web {#web-search}

Em **Inteligência**, a seguir a **Modelos**, **Pesquisa na web** lista aquilo com que a sua tripulação pode pesquisar na web, cada fonte com um interruptor.

- **Codex** pesquisa com o seu plano do Codex e conta para o plafond dele; as pesquisas da sua tripulação vão para a OpenAI. Aparece enquanto houver uma subscrição do Codex ligada.
- **Claude** pesquisa com o seu plano do Claude e conta para o plafond dele; as pesquisas vão para a Anthropic. Aparece enquanto houver uma subscrição do Claude ligada.
- **Brave Search** e **Exa** aparecem depois de os adicionar com a sua própria chave de API, a seguir aos seus planos; as pesquisas vão para esse serviço e são cobradas na sua chave.
- **Exa Free** é a pesquisa pública gratuita da Exa, sem conta; a Exa pode guardar as pesquisas que recebe. Está sempre lá, em último lugar.

Todas as fontes começam permitidas.
Um tripulante pesquisa com a pesquisa do próprio plano quando essa fonte está permitida; caso contrário, usa a primeira fonte permitida da lista.
Um tripulante que trabalha noutro dos seus computadores pesquisa a partir desse computador, com as subscrições lá ligadas, e ignora um plano que esse computador não tenha.
Só são enviadas as palavras que ele pesquisa, nunca o seu projeto.
Quando a Exa Free está ocupada, o tripulante é informado de que está limitada de momento, e tenta novamente mais tarde ou usa endereços que já conhece.
Se desativar todas as fontes, a sua tripulação fica sem ferramenta de pesquisa.
Tab chega a cada interruptor, e Espaço ativa-o ou desativa-o.

Por baixo da lista, **Adicionar serviço de pesquisa** oferece **Brave Search** e **Exa com a sua chave**, para um serviço de pesquisa que paga com a sua própria chave de API.
Escolha um, cole a chave de API dele e escolha **Adicionar**; o campo nunca mostra a chave, e Esc cancela.
O Infinitary guarda a chave em [Segredos](/pt-pt/secrets/) e só a envia para esse serviço, com cada pesquisa.
Se a chave já estiver em Segredos, peça antes ao seu imediato que [a dê ao serviço](/pt-pt/secrets/#when-another-service-needs-one).
O serviço aparece então na lista a seguir aos seus planos e antes da Exa Free, com o seu próprio interruptor.
Se o serviço recusar a sua chave, a linha dele di-lo: remova o serviço e volte a adicioná-lo com uma chave que funcione.
Para remover um serviço, escolha **Remover** na linha dele e depois **Remover serviço**; o Infinitary esquece a chave.

## Geração de imagens {#image-generation}

Em **Inteligência**, a seguir a **Pesquisa na web**, **Geração de imagens** lista aquilo com que a sua tripulação pode criar imagens, cada opção com um interruptor.

- **Codex** cria imagens com o modelo de imagens da OpenAI através do seu plano do Codex e conta para o plafond dele; o prompt do tripulante e as imagens que ele indica vão para a OpenAI. Aparece enquanto houver uma subscrição do Codex com um plano pago ligada, no computador onde o seu imediato está ou num que execute o seu trabalho.
- **Grok** cria imagens com o Grok Imagine da xAI através da sua subscrição do Grok e conta para o plafond dele; o prompt do tripulante e as imagens que ele indica vão para a xAI. Aparece enquanto houver uma subscrição do Grok ligada, no computador onde o seu imediato está ou num que execute o seu trabalho; uma chave de API do Grok nunca cria imagens.

Ambos começam ativados.
Um tripulante cria uma imagem quando o trabalho precisa de uma, como um ícone, um sprite ou uma ilustração. Guarda-a como um novo PNG ou JPEG na cópia de trabalho ou na pasta da tarefa, nunca por cima de um ficheiro.
Observa cada imagem antes de a usar.
A sua tripulação tenta primeiro o Codex e depois o Grok. O Grok só cria imagens JPEG sem fundo transparente, por isso um PNG ou uma imagem transparente vem sempre do Codex.
Um tripulante que trabalha noutro dos seus computadores cria lá as imagens, com as subscrições ligadas nesse computador.
Os planos Free do Codex não criam imagens. Quando o plafond de um plano se esgota, a sua tripulação não cria nenhuma com ele, a não ser que **Continuar com créditos** esteja ativado nessa conta.
A sua tripulação só cria imagens com o Grok enquanto o medidor do Grok mostrar que restam créditos partilhados.
Se desativar um interruptor, a sua tripulação não cria imagens com essa opção.
Tab chega a cada interruptor, e Espaço ativa-o ou desativa-o.

## Geração de vídeos {#video-generation}

Em **Inteligência**, a seguir a **Geração de imagens**, **Geração de vídeos** permite que a sua tripulação crie vídeos curtos com o Grok Imagine da xAI através da sua subscrição do Grok.
Aparece enquanto houver uma subscrição do Grok ligada, no computador onde o seu imediato está ou num que execute o seu trabalho; uma chave de API do Grok nunca cria vídeos.

Começa ativada.
Um tripulante só cria um vídeo quando o trabalho precisa de um, como um vídeo de lançamento ou um fundo em movimento. Guarda-o como um novo MP4 na cópia de trabalho ou na pasta da tarefa, nunca por cima de um ficheiro.
Um vídeo dura de 1 a 15 segundos: 6 segundos a 720p e sem som, a não ser que o trabalho peça outra coisa.
**Modelo** escolhe com que modelo se cria cada vídeo, e cada opção mostra o preço da xAI por segundo.
Os vídeos contam para o seu plafond do Grok e gastam muito mais do que as imagens.
A sua tripulação só começa um vídeo enquanto o medidor do Grok mostrar pelo menos 10% disponível, e cria um de cada vez em cada subscrição.
Um tripulante que trabalha noutro dos seus computadores cria lá os vídeos, com a subscrição do Grok ligada nesse computador.
Se desativar o interruptor, a sua tripulação não cria vídeos.
Tab chega ao interruptor e ao modelo, e Espaço ativa ou desativa o interruptor.

## Conversas longas {#long-conversations}

Quando uma conversa fica longa, o seu imediato e a tripulação resumem-na e continuam a partir do resumo, para que cada mensagem custe menos e continue a caber no modelo.
Em **Inteligência**, **Resumir conversas longas a partir de** define quando isso acontece.

- **Automático** resume a conversa de um tripulante aos 300 000 tokens, e a do seu imediato mais tarde quando a tripulação é grande, até aos 500 000. Ambos resumem mais cedo quando um modelo cobra mais a partir de um ponto mais baixo.
- **150 000 tokens**, **200 000 tokens**, **300 000 tokens** ou **500 000 tokens** resume nesse número, ou no limite do próprio modelo quando este é menor.
- **O limite de cada modelo** só resume perto do limite do próprio modelo, que pode ser de um milhão de tokens.

Perto do limite do próprio modelo, uma conversa é resumida um pouco antes do ponto definido, enquanto ainda há espaço para escrever o resumo.
Um número mais baixo custa menos; um mais alto mantém mais da conversa na íntegra.
Quando o número que escolhe deixa um modelo ultrapassar um ponto em que os pedidos custam mais, a linha indica esse modelo e esse ponto.
Uma conversa já aberta segue a alteração na mensagem seguinte, também nos seus outros computadores; uma conversa com o Claude segue-a da próxima vez que arrancar.
