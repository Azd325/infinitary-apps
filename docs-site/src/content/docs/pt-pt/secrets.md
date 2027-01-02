---
title: Segredos
description: Guarde as palavras-passe e as chaves de que a sua tripulação precisa, permita cada uso num cartão e veja o que as usou.
---

Os Segredos guardam as palavras-passe e as chaves de que a sua tripulação precisa para trabalhar, como a chave que publica o seu site.
Um tripulante usa um segredo pelo nome, e só depois de permitir esse uso.
Cada valor vai diretamente para os Segredos no seu computador. Nem o imediato nem a tripulação o recebem, e fica oculto a menos que o copie.

<img class="picture-dark" src="/pictures/secrets-dark.webp" alt="Definições, secção Segredos: três segredos protegidos, a chave de e-mail da newsletter para Production, a palavra-passe da base de dados da loja para Staging e a chave do serviço de meteorologia para Personal, nenhum usado até agora. A linha da palavra-passe da base de dados da loja está aberta em Uso pela tripulação, com Pergunta-lhe escolhido ao lado de Sempre permitido, e em Copiar valor, Substituir e Esquecer. Veem-se também Procurar segredos, Adicionar segredo, Trazer de outra ferramenta e Acesso, histórico e recuperação, e, por baixo, uma lista vazia de Sites com sessão iniciada." width="1186" height="667" />
<img class="picture-light" src="/pictures/secrets-light.webp" alt="Definições, secção Segredos: três segredos protegidos, a chave de e-mail da newsletter para Production, a palavra-passe da base de dados da loja para Staging e a chave do serviço de meteorologia para Personal, nenhum usado até agora. A linha da palavra-passe da base de dados da loja está aberta em Uso pela tripulação, com Pergunta-lhe escolhido ao lado de Sempre permitido, e em Copiar valor, Substituir e Esquecer. Veem-se também Procurar segredos, Adicionar segredo, Trazer de outra ferramenta e Acesso, histórico e recuperação, e, por baixo, uma lista vazia de Sites com sessão iniciada." width="1186" height="667" />

## Onde ficam os seus segredos {#where-your-secrets-live}

Abra **Definições** e depois **Segredos**, ou procure **Abrir Segredos** na pesquisa de comandos.

**Segredos protegidos** lista cada segredo pelo nome e pelo lugar, e diz que tarefa o usou pela última vez, e quando.
**Procurar segredos** encontra um segredo pelo nome, pelo lugar ou pela última tarefa que o usou.

Quando o seu imediato está num Mac, a linha por baixo da lista diz, nesse Mac: “Guardados neste computador. A sua tripulação usa-os, mas nunca os vê, a menos que copie um.”
Num computador que o controla, a linha indica antes o nome desse Mac, por exemplo: “Guardados em Mac mini, onde está o seu imediato. A sua tripulação usa-os, mas nunca os vê.”
No Linux e no Windows, diz que a sua tripulação só os usa com a sua aprovação, mas que qualquer programa que execute pode aceder-lhes enquanto o armazenamento de segredos do seu sistema estiver desbloqueado.

No Linux sem ecrã, ou após um arranque com o porta-chaves bloqueado, o Infinitary usa o TPM do computador, se puder.
Se o porta-chaves estiver bloqueado, desbloqueie-o antes uma vez.
Sem um armazenamento de segredos ou um porta-chaves, um computador que usa o TPM não guarda nenhuma cópia no porta-chaves.
O TPM abre os Segredos no arranque.
A partir daí, os programas executados na sua conta podem lê-los.
Encripte o disco para os proteger caso alguém leve o computador.
systemd 250–255: outros membros do grupo tss também os podem abrir.

No Ubuntu 24.04, por exemplo, o cartão de reinício pode oferecer o comando `sudo usermod -aG tss` seguido do nome da sua conta.
Isto dá à sua conta acesso a todo o TPM.
Escolha **Executar por SSH** num computador que controla o seu imediato. Em alternativa, escolha **Copiar linha**, execute o comando e escolha **Já o executei**.
Quando o comando for concluído com êxito, reinicie o computador Linux e desbloqueie o porta-chaves uma vez, para que o TPM possa abrir os Segredos nos reinícios seguintes.
Se, em vez do comando, o cartão indicar pacotes em falta, instale-os primeiro.

Os Segredos ficam no computador onde está o seu imediato.
Num computador que controla o seu imediato a partir de outro lugar, **Definições** e depois **Segredos** mostra os mesmos segredos.
Aí pode adicionar, substituir e esquecer um segredo, terminar um acesso, rever ou cancelar um pedido em espera, e exportar ou eliminar o **Histórico de uso**.
O KWallet e o KeePassXC continuam a ter de ser desbloqueados no ecrã do próprio computador.
Se o armazenamento de segredos do seu imediato for o GNOME Keyring no Linux, também o pode desbloquear ou configurar a partir daí ([Quando não é possível abrir os Segredos](#when-secrets-cannot-open)).
Pode [configurar o primeiro dispositivo que aprova](#when-your-computer-cannot-confirm-you) a partir de qualquer computador que controle o seu imediato, incluindo com Linux.
Um Mac ou PC com Windows que aprova também oferece **Copiar valor**, **Cópia de segurança e restauro** e **Recomeçar**.
Numa janela ligada de um Mac ou PC com Windows já configurado para aprovar, pode remover uma decisão guardada ou parar as aprovações de um dispositivo. Para isso, use o Touch ID, a palavra-passe ou o Windows Hello desse computador.
As alterações feitas noutro computador aos segredos, aos acessos e ao histórico de uso aparecem em **Atividade**, com o nome desse computador.

## Guardar um segredo {#keep-a-secret}

1. Escolha **Adicionar segredo**.
2. Dê-lhe um **Nome**, como “Publicação do site”.
3. Cole o valor em **Valor do segredo**.
4. Se guardar dois segredos com o mesmo nome, distinga-os com **Lugar (opcional)**, como staging ou produção.
5. Deixe **Uso pela tripulação** em **Pergunta-lhe**, ou escolha **Sempre permitido** para a tripulação o poder usar sem cartão ([Sempre permitido](#always-allowed)).
6. Escolha **Guardar segredo**.

O valor fica oculto depois de guardado.
Só um uso que permita o recebe, a menos que o copie.
Abra a linha de um segredo para [copiar o valor](#copy-a-value), ou para usar **Substituir** ou **Esquecer**.
Esquecer remove-o do computador onde está o seu imediato, mas não desativa a chave no lugar onde foi criada.

### Quando um tripulante precisa de um segredo que não guardou {#when-a-crewmate-needs-one-you-have-not-kept}

Um tripulante que precisa de um segredo que não guardou pede-o pelo nome, nunca pelo valor.
O Infinitary mostra então um cartão próprio, como “Adicionar Publicação do site aos Segredos?”, com o motivo do tripulante nas palavras dele.
Quando tem de criar ou encontrar o segredo, o cartão também mostra **Como obter**: os passos, nomes ou lugares que o tripulante reuniu para este caso, e uma linha que diz quem os escreveu.
Verifique cada endereço que o cartão mostra antes de iniciar sessão nele.

Escreva ou cole cada valor no campo oculto que o Infinitary desenha no cartão e escolha **Guardar segredo**.
**Não guardar** não guarda nada.
O tripulante recebe o nome do segredo, nunca o valor, e cada uso continua a pedir a sua permissão.

Escreva um segredo apenas num campo desenhado pelo Infinitary, nunca no campo de resposta de um cartão nem na sua caixa de mensagem.

## Copiar um valor {#copy-a-value}

Quando precisar de um valor, por exemplo para colar uma chave num site, abra a linha do segredo e escolha **Copiar valor**.
No computador do imediato, o macOS aceita o Touch ID ou a sua palavra-passe, o Linux pede a sua palavra-passe e o Windows aceita o Windows Hello ou a sua palavra-passe do Windows.
Num computador ligado e configurado para aprovar, use o Touch ID num Mac ou o Windows Hello num PC. Só a palavra-passe não autoriza essa cópia.

O valor vai apenas para a área de transferência do computador em que confirmou a cópia.
Num Mac e no Windows, não passa para os seus outros dispositivos.
No Linux, uma ferramenta de histórico da área de transferência pode ainda guardá-lo, e a linha avisa disso.

A linha diz então “Copiado. Sai da área de transferência às” e uma hora, 90 segundos depois da cópia.
O Infinitary limpa-o nessa altura, ou quando escolher **Limpar agora**, ou quando sair do Infinitary.
Se entretanto tiver copiado outra coisa, não mexe na sua área de transferência.

No computador do imediato, a linha do segredo e o [Histórico de uso](#use-history-and-backups) mostram **Copiado por si**. Num Mac ou PC com Windows ligado, a linha regista quando autorizou a cópia. O Histórico de uso indica o computador que a autorizou, não se o valor chegou à área de transferência dele.
Quando o seu computador não consegue confirmar a sua identidade, o botão fica desativado e a linha diz porquê.

O seu imediato nunca copia um valor.
Peça-lhe um e ele traz-lhe um cartão, como “Abrir Publicação do site nos Segredos”, cujo botão **Abrir Segredos** abre a linha desse segredo.

## Permitir um uso {#allow-a-use}

Quando um tripulante quer usar um segredo, o Infinitary mostra um cartão cujo título indica a tarefa que pede, como “Permitir que “Publicar a compilação” use a chave do App Store Connect?”.
O cartão diz exatamente o que o receberia:

- **Porque pergunta**: o motivo de lhe perguntar agora, como ser a primeira vez que esta tarefa usa o segredo.
- **Segredo**: cada segredo, e o nome com que o programa o recebe.
- **Executa**: o comando exato.
- **Executa dentro de**: o contentor ou a máquina virtual da própria tarefa, quando os comandos dela [são executados aí](/pt-pt/projects/#working-copies).
  O programa inicia-se aí e, enquanto estiver em execução, o segredo não fica protegido dos outros programas que lá estejam.
  Numa [sandbox na nuvem](/pt-pt/projects/#cloud-sandboxes), o segredo sai dos seus computadores, por isso o Infinitary pergunta sempre, seja o que for que tenha permitido antes.
- **Motivo do tripulante**: o motivo do tripulante, nas palavras dele.

**Tudo o que foi verificado** lista o que o Infinitary verificou sobre o programa, e o que não conseguiu verificar.
Depois escolha:

- **Só desta vez** dá o segredo só a esta execução.
- **Permitir nesta tarefa** dá o segredo a esta execução e deixa qualquer programa dessa tarefa voltar a usar os mesmos segredos até a tarefa fechar, com quaisquer argumentos ou script.
  Mantém-se quando o Infinitary reinicia, até a tarefa fechar, substituir o segredo ou premir **Terminar acesso** na linha do segredo em Definições → Segredos.
  Só é oferecido para a tarefa de um tripulante, e nunca para um segredo configurado para perguntar sempre.
  Também o pode escolher num telemóvel, Mac ou PC com Windows que aprova usos de segredos, para que uma série de execuções de uma tarefa lhe pergunte só uma vez.
  Quando o programa é executado noutro computador que executa trabalho, abrange só as execuções dessa tarefa nesse computador, e a linha ao lado do botão indica o nome do computador.
- **Permitir neste projeto** dá o segredo a esta execução e deixa qualquer programa de qualquer tarefa desse projeto voltar a usar os mesmos segredos, em qualquer um dos seus computadores.
  Serve para um segredo que todas as tarefas novas de um projeto pedem, e dura até lhe pôr fim ([Permitido num projeto](#allowed-for-a-project)).
  É oferecido para uma tarefa de um projeto, no Infinitary do computador onde está o seu imediato ou num Mac ou PC com Windows que aprova usos de segredos.
- **Permitir sempre** dá o segredo a esta execução e põe todos os segredos do cartão em [Sempre permitido](#always-allowed): qualquer tarefa de qualquer projeto, até o desativar nas Definições.
  Só é oferecido no Infinitary do computador onde está o seu imediato.
- **Agora não** recusa, e a execução seguinte volta a perguntar.

As opções que permitem partilham um único botão **Permitir**, que começa em **Permitir nesta tarefa** quando o cartão a oferece; a seta dele abre as outras ([Escolher que permissão dar](/pt-pt/cards-and-decisions/#choose-which-yes)).
A linha por cima do botão diz até onde vai a opção que ele indica.

Cada permissão pede primeiro que confirme: num Mac com o Touch ID ou a sua palavra-passe, no Linux com a sua palavra-passe, e no Windows com o Windows Hello ou a sua palavra-passe do Windows.
Onde o Windows Hello está configurado, o Windows pede o rosto, a impressão digital ou o PIN em vez da palavra-passe.
Quem recebe um segredo pode ficar com ele.
Quando o motivo do tripulante refere um teste, como experimentar uma chamada de voz, permitir também dá a essa tarefa o seu sim para o teste até a tarefa terminar. Assim, o tripulante só lhe pergunta neste cartão.
Permitir nunca aprova mais nada, como fazer um deploy ou enviar alguma coisa.
O tripulante sabe quando o programa começa, para poder continuar, e se a execução terminou, mas nunca o que ela escreveu.
Um pedido espera por si enquanto a respetiva tarefa estiver aberta, por isso pode responder-lhe horas depois.
Se entretanto tiver mudado alguma coisa que ele usaria, como o programa ou o segredo, o Infinitary não executa nada e o tripulante volta a perguntar.
Um tripulante que volta a pedir o mesmo programa com os mesmos segredos atualiza a execução em espera, em vez de acrescentar outra.
Se o Infinitary fechar enquanto um pedido espera ou o programa está em execução, o tripulante sabe como acabou quando o Infinitary voltar a abrir.

Enquanto um pedido espera, Definições → Segredos mostra-o no topo, com **Rever pedido** para abrir o respetivo cartão.

### Quando há várias execuções à espera {#when-several-runs-wait}

Quando os tripulantes pedem várias execuções ao mesmo tempo, de uma tarefa ou de várias, um só cartão mostra cada execução numa linha, com a tarefa que pediu.
Todas as linhas já vêm marcadas, e o número por cima dos botões diz quantas está a permitir; desmarque uma execução que não queira.
Uma só confirmação permite todas as execuções marcadas, cada uma exatamente como a sua linha a mostra. Uma execução desmarcada é recusada, e o tripulante fica a saber.
**Permitir em cada tarefa**, **Permitir em cada projeto** e **Permitir sempre** só aparecem quando todas as execuções do cartão os poderiam ter.
**Permitir sempre** põe em “Sempre permitido” todos os segredos que as execuções marcadas indicam.
Uma execução pedida enquanto o cartão está aberto junta-se a ele. Premir um botão no cartão tal como estava antes não faz nada, por isso leia-o de novo e escolha.
Um pedido que o Infinitary faz para uso próprio, e não para um tripulante, mantém um cartão à parte.
Um telemóvel, Mac ou PC com Windows que aprova pelo computador onde está o seu imediato permite todas as execuções marcadas com um só toque e uma só confirmação, como Face ID, Touch ID ou Windows Hello. Pode fazê-lo só desta vez ou em cada tarefa.
Um dispositivo com uma versão mais antiga do Infinitary permite uma execução marcada de cada vez.

### Quando uma ligação precisa de um segredo {#when-a-connection-needs-one}

Um servidor MCP que executa um programa pode precisar de uma chave que já guarda nos Segredos.
Peça ao seu imediato que dê a chave ao servidor: o Infinitary mostra um cartão com o segredo, a ligação, o programa dela e a variável em que a chave chega.
**Permitir** pede-lhe que confirme uma vez, e a ligação passa a receber a chave em cada arranque, sem mais perguntas.
O que aí tinha em “Permitir sempre” mantém-se, e pode adicionar um novo servidor com o mesmo toque.
Se o programa não arrancar com a chave, nada muda.
A ligação guarda a sua própria cópia: **Substituir** também a atualiza aí, enquanto **Esquecer** a deixa ficar até remover a ligação.

### Quando outro serviço precisa de um segredo {#when-another-service-needs-one}

O seu imediato também pode dar um segredo guardado a qualquer outra coisa nas Definições que aceite uma chave, para nunca ter de a colar aí:

- um serviço de **Pesquisa na web**, o Gemini ou a OpenAI em **Voz em direto**, um modelo de decisão e os **Relatórios de utilização**
- o bot do Discord, o seu próprio cliente da Google e a sua própria app para um servidor MCP
- um alojamento de código, como o GitLab, e uma API personalizada

O cartão indica o segredo, o que o recebe e cada endereço para onde a chave é enviada.
**Permitir** pede-lhe que confirme uma vez; o Infinitary testa então a chave e só guarda uma cópia se funcionar.
A cópia é usada sem mais perguntas até a remover nas Definições.
A Google e um servidor MCP continuam a pedir-lhe depois que inicie sessão no navegador.
**Substituir** também atualiza a cópia aí, enquanto **Esquecer** a deixa ficar e diz onde.
Continua a poder escrever uma chave nas Definições.

## Decisões guardadas {#saved-decisions}

Abra **Acesso, histórico e recuperação** por baixo da lista de segredos e depois **Decisões guardadas**.
Cada decisão que guardou com **Permitir sempre** numa versão anterior do Infinitary aparece como uma frase, e continua a abranger só essa execução exata.
**Permitir sempre** já não guarda decisões novas: põe os segredos em [Sempre permitido](#always-allowed).
Aqui pode **Remover** uma: o seu computador pede-lhe que confirme, e a tripulação volta a perguntar-lhe antes do uso seguinte.

## Sempre permitido {#always-allowed}

Cada segredo está em **Pergunta-lhe**, como começa, ou em **Sempre permitido**.
Um segredo em **Sempre permitido** é usado sem cartão por qualquer programa que a sua tripulação execute, em qualquer tarefa, em qualquer um dos seus computadores.
Serve para uma chave cujo fornecedor limita o que ela pode gastar, como uma chave de API com limite de utilização, em que aprovar cada uso só atrasa o trabalho.
Quem o recebe pode guardá-lo ou enviá-lo, por isso escolha esta opção só para uma chave com limite de gastos no fornecedor.

Abra a linha do segredo em Definições → **Segredos** e prima **Sempre permitido** ao lado de **Uso pela tripulação**. A linha diz o que isso implica e, quando escolher **Permitir sempre**, o seu computador pede-lhe que confirme.
A linha passa a mostrar “Sempre permitido” antes do último uso, e mantém esse aviso por baixo da opção.
Prima **Pergunta-lhe** para voltar atrás: a linha pergunta “Perguntar antes de ser usado?” e depois o seu computador pede-lhe que confirme.
Também pode ativar ou desativar a opção, remover uma decisão guardada ou parar aprovações a partir de um Mac ou PC com Windows ligado e configurado para aprovar usos de segredos.

Um uso com vários segredos só é executado sem cartão quando todos estão em “Sempre permitido”.
“Sempre permitido” é o seu sim a que a tripulação use o segredo e ao que isso gasta. Tudo o resto que a execução faça, como enviar, fazer um deploy ou publicar, continua a pedir a sua permissão.
O **Histórico de uso** marca cada um destes usos com “Permitido pela sua definição”.
**Copiar valor** continua a pedir confirmação de cada vez.
**Substituir** mantém a definição, e **Esquecer** elimina-a.
A sua organização pode desativar “Sempre permitido”. Nesse caso, todos os segredos voltam a perguntar, e a definição regressa quando a política for retirada ([Gerir o Infinitary na sua organização](/pt-pt/manage-in-your-organization/)).

## Permitido num projeto {#allowed-for-a-project}

**Permitir neste projeto**, no cartão de um segredo, é uma permissão para um só projeto: qualquer programa de qualquer tarefa dele pode usar esse segredo sem cartão.
Uma tarefa de outro projeto continua a perguntar, e uma tarefa que mova para outro projeto segue o novo.
Quem recebe o segredo pode guardá-lo ou enviá-lo, como em todas as permissões.

Abra a linha do segredo em Definições → **Segredos** para ver cada projeto em que está permitido, em **Uso pela tripulação**, com o último dia em que foi usado.
**Terminar acesso** termina-o logo, a partir de qualquer computador que controle o seu imediato, e a execução seguinte volta a perguntar.
Também termina quando substitui ou esquece o segredo, quando remove o projeto e quando o seu imediato muda para outro computador.
Não termina por passar o tempo.

Um uso com vários segredos é executado sem cartão quando cada um está permitido na tarefa, permitido no projeto ou em “Sempre permitido”.
Este é o seu sim a que a tripulação use o segredo nesse projeto e ao que isso gastar; enviar, fazer um deploy ou publicar continua a perguntar.
O **Histórico de uso** marca cada um desses usos como “Permitido no seu projeto”.
A sua organização pode desativar isto juntamente com “Sempre permitido”; volta quando a política for retirada.

## Aprovar a partir do telemóvel {#approve-from-your-phone}

Pode permitir um uso a partir do seu iPhone ou iPad quando estiver longe do computador.

1. Em Definições → **Dispositivos**, ative **Aprova usos de segredos** na linha do seu telemóvel.
2. Abra o Infinitary no telemóvel, que mostra então o código dele.
3. Escolha **Comparar códigos** e verifique se o código no cartão do seu computador é igual ao das Definições do telemóvel → **Este telemóvel** → **Aprovações de Segredos**.
4. Escolha **Confirmar e permitir** no seu computador, que lhe pede que confirme.

A partir daí, o cartão de um pedido no telemóvel oferece **Só desta vez** e **Agora não**, e também **Permitir nesta tarefa** quando o cartão tem essa opção.
Cada permissão pede o Face ID, o Touch ID ou o código do telemóvel.
Num Mac ou PC com Windows que aprova, escolha **Permitir neste projeto**, **Permitir sempre** ou **Permitir durante 10 minutos** e confirme nele, mesmo que o computador onde está o seu imediato não tenha ecrã.
Um Mac que controla o seu imediato a partir de outro lugar também pode aprovar usos, configurado da mesma forma na linha dele.
Um PC com Windows também pode, com o Windows Hello em cada permissão.
Se o Windows Hello não estiver configurado nesse PC, a linha dele diz para o configurar aí primeiro; a sua palavra-passe do Windows nunca aprova em vez dele.

Para parar, desligue o interruptor, ou escolha **Parar aprovações** em **Dispositivos que aprovam**, dentro de **Acesso, histórico e recuperação**.

## Trazer segredos de outra ferramenta {#move-secrets-from-another-tool}

Se guarda segredos noutra ferramenta, como o Automic Vault, um ficheiro .env ou o Porta-chaves do seu Mac, um tripulante pode trazê-los para os Segredos sem ver nenhum valor.

1. Escolha **Trazer de outra ferramenta** em Definições → Segredos, ou **Trazer segredos de outra ferramenta** na pesquisa de comandos.
2. A sua caixa de mensagem começa o pedido ao seu imediato; indique a ferramenta e envie-o.
3. O tripulante mostra um cartão, como “Trazer 3 segredos do Automic Vault?”, que indica o comando que executa ou o ficheiro que lê, e porquê.
4. Marque cada segredo a guardar e escolha **Trazer para os Segredos**, ou **Não trazer**.

É o próprio Infinitary que executa o comando ou lê o ficheiro, e só guarda o que marcar.
Para um ficheiro como um .env, **Ler** mostra primeiro uma lista dos nomes que contém.
O tripulante recebe nomes, nunca um valor, e a cópia na outra ferramenta fica como está.
Pode escolhê-los na janela do Infinitary no computador onde está o seu imediato, ou no cartão no seu iPhone ou iPad.
Quando o comando precisa de uma chave guardada nos Segredos, como a chave de desbloqueio do seu cofre, **Trazer para os Segredos** pede-lhe que confirme no dispositivo em que escolher, tal como uma permissão. Um telemóvel, Mac ou PC com Windows precisa de ter primeiro **Aprova usos de segredos** ativado.

Quando a ferramenta está noutro dos seus computadores que executam trabalho, indique o nome desse computador no pedido, e um tripulante que trabalha nele traz os segredos de lá.
O cartão continua a aparecer no computador onde está o seu imediato, com uma linha **No computador** que indica onde o comando é executado.
Quando escolhe **Trazer para os Segredos**, esse computador executa o comando e envia só os segredos que marcou, uma vez, pela ligação entre os seus computadores.
**Ler** envia uma vez todos os valores que o ficheiro contém, para o cartão poder listar os nomes, e os Segredos continuam a guardar só o que marcar.
Quando esse comando precisa de uma chave guardada nos Segredos, confirma-o da mesma forma, e o Infinitary envia a chave para esse computador só para essa execução.

## Trazer uma chave de um site {#move-a-key-from-a-website}

Quando cria uma chave nova num site, no navegador de uma tarefa, o tripulante vê que a página mostra uma chave, nunca a chave em si.
Pode mostrar um cartão que traz a chave para os Segredos, para não ter de copiar nada.

1. Leia o cartão: indica o site, a página, as palavras ao lado da chave, o nome com que vai ser guardada e porquê.
2. Escolha **Trazer para os Segredos**, ou **Não trazer**.

Quando escolhe, o Infinitary lê de novo a chave na página, e não guarda nada se a página tiver mudado.
O tripulante recebe o nome da chave, nunca a chave.
O texto escrito numa página, como um número de cartão, um código ou uma palavra-passe, nunca é trazido desta forma.
Quando um site só dá a chave pelo seu próprio botão Copiar ou dentro de uma caixa de texto, o tripulante pede-lhe num cartão que a cole nos Segredos.

## Chaves das suas integrações {#keys-for-your-integrations}

Quando inicia sessão no Google, GitHub, GitLab, Bitbucket ou num servidor MCP, ou adiciona um servidor MCP com chaves, em Definições → **Integrações**, o Infinitary guarda essas chaves nos Segredos.
Também guarda aí o segredo do cliente da Google que configurar.
Os Segredos listam-nas com **Gerir nas Integrações** em vez de Substituir e Esquecer.
A chave de um servidor também oferece **Copiar valor**; a entrada de um início de sessão, não.
O Infinitary usa-as sem perguntar, porque iniciar sessão, ou adicionar o servidor com as suas chaves, foi o seu consentimento.
A sua tripulação não pode vê-las nem pedir para as usar.
Termine a sessão, ou remova o servidor, nas Integrações para as esquecer.
Veja [Integrações](/pt-pt/integrations/).

## Histórico de uso e cópias de segurança {#use-history-and-backups}

O **Histórico de uso** lista cada uso: que segredos, o motivo, o programa, como foi permitido e como terminou, nunca um valor.
Quando a execução de um tripulante falha por um motivo que o Infinitary consegue identificar, como um ficheiro necessário que ficou fora da cópia, a linha também indica esse motivo. Nunca mostra o que a execução escreveu.
Quanto aos usos que a app faz por si com uma chave ou um início de sessão que lhe deu, como a **Pesquisa na web** ou um modelo de decisão, a lista mostra os dez mais recentes um a um. Os mais antigos são contados numa linha por dia, com a forma como terminaram.
O histórico fica guardado até o eliminar, com **Exportar histórico** e **Eliminar histórico**.

**Cópia de segurança e restauro** tem **Guardar cópia de segurança encriptada**, que guarda uma cópia encriptada e uma chave de recuperação separada.
Guarde-as em lugares diferentes: quem tiver as duas pode ler os valores guardados, e não há forma de repor a chave.
Num Mac ou PC com Windows que aprova, escolha os dois ficheiros e confirme nesse computador. A cópia de segurança fica onde a guardar.
**Restaurar da cópia de segurança** substitui os valores guardados e apaga as decisões guardadas, “Sempre permitido”, as aprovações de dispositivos e os acessos temporários.

## Quando o seu computador não consegue confirmar a sua identidade {#when-your-computer-cannot-confirm-you}

Alguns computadores não têm forma de confirmar a sua identidade, como um computador Linux que executa o AppImage, ou um PC com Windows sem Windows Hello cuja conta não tem palavra-passe.
Nesses, os Segredos continuam a guardar os inícios de sessão das **Integrações**, mas nenhum novo uso pela sua tripulação pode ser permitido.
Um aviso no topo da secção Segredos diz isso e como resolver, por exemplo instalando o pacote .deb, .rpm ou Arch.
Pode ter um computador Linux com o pacote .deb, .rpm ou Arch sem ambiente de trabalho no próprio ecrã, ou a que acede por ambiente de trabalho remoto ou SSH. Nesse caso, o aviso indica antes a configuração de um dispositivo que aprova, como se descreve abaixo.
Num PC com Windows nessa situação, o aviso indica que defina uma palavra-passe nas Definições do Windows, em Contas → Opções de início de sessão, onde também pode configurar o Windows Hello.
Depois de cada arranque do Infinitary, o aviso aparece quando prime OK na Segurança do Windows sem escrever uma palavra-passe.
**Adicionar segredo** e **Trazer de outra ferramenta** ficam desativados. O mesmo acontece a **Aprova usos de segredos** em Definições → **Dispositivos** nesse computador, a **Remover** em **Decisões guardadas** e a **Parar aprovações**.
**Guardar cópia de segurança encriptada** e **Restaurar da cópia de segurança** também ficam desativados, porque cada um exige que esse computador confirme a sua identidade.
Um uso abrangido por uma decisão guardada ou pela permissão de um projeto, ou cujos segredos estão todos em “Sempre permitido”, continua a ser executado.
Se um telemóvel, Mac ou PC com Windows já aprova usos de segredos, a secção indica o nome dele, tal como cada uso em espera. Permita cada uso a partir daí, uma vez ou para a respetiva tarefa. **Adicionar segredo** e **Trazer de outra ferramenta** continuam ativos.
Num Mac ou PC com Windows que aprova, também pode escolher **Permitir neste projeto**, **Permitir sempre** ou **Permitir durante 10 minutos** quando forem oferecidos, ou ativar ou desativar **Sempre permitido** para uma chave.
Se uma janela ligada de um Mac ou PC com Windows já estiver configurada para aprovar, **Remover** e **Parar aprovações** voltam a estar disponíveis nas definições de **Segredos** do imediato.
Depois de responder aí à pergunta, abra os **Segredos** no computador indicado e confirme com o Touch ID, a palavra-passe ou o Windows Hello dele.

Para o primeiro dispositivo que aprova, use qualquer computador que controle o seu imediato e possa confirmar a sua identidade. Para outro dispositivo, use um Mac ou PC com Windows que controle o seu imediato e já esteja configurado para aprovar. Se nenhum estiver configurado e o computador do seu imediato não conseguir confirmar a sua identidade, pode confirmá-la em qualquer Mac ou PC com Windows que controle o seu imediato.

1. Em Definições → **Dispositivos** nesse computador, ative **Aprova usos de segredos** na linha do telemóvel, Mac ou PC com Windows que deve aprovar.
2. Quando o cartão aparecer, verifique se o código dele é igual ao que esse dispositivo mostra.
3. Escolha **Confirmar e permitir** no cartão, no computador que está a usar, que pede o seu próprio Touch ID, Windows Hello ou palavra-passe.

A **Atividade** indica então o computador que confirmou.

## Quando não é possível abrir os Segredos {#when-secrets-cannot-open}

Se os Segredos ainda estiverem bloqueados quando o seu imediato arrancar no Linux, aparece um cartão em todas as janelas.
Até os desbloquear, a tripulação não pode usar os segredos guardados, os inícios de sessão das Integrações nem as chaves da Google e do MCP.
Com o GNOME Keyring, escreva a palavra-passe do porta-chaves no cartão, mesmo a partir de outro computador.
Num telemóvel ou tablet, prima **Desbloquear** no aviso por baixo da caixa de mensagem e escreva aí a palavra-passe.
Com o KWallet ou o KeePassXC, desbloqueie o armazenamento no próprio computador Linux.
O cartão desaparece de todas as janelas assim que os Segredos abrem.

Se o TPM mudar ou for limpo, escolha **Recuperar os Segredos** no cartão ou em Definições → Segredos e escreva a palavra-passe do GNOME Keyring.
O Infinitary bloqueia o porta-chaves para verificar a sua palavra-passe.
Uma palavra-passe errada deixa-o bloqueado.
A recuperação mantém os valores, mas repõe as permissões guardadas, “Sempre permitido” e os dispositivos que aprovam.
Se se esqueceu da palavra-passe, usa o KWallet ou o KeePassXC, ou não tem uma cópia utilizável, restaure uma cópia de segurança ou escolha **Recomeçar** em Definições → Segredos. O computador tem de confirmar a sua identidade. Recomeçar apaga os valores. Se o computador usar um porta-chaves, o Infinitary guarda nele uma nova cópia de recuperação. Se estiver bloqueado, o Infinitary guarda a cópia da próxima vez que ler os Segredos com o porta-chaves aberto.

Se o TPM ainda abrir os Segredos mas o porta-chaves impedir uma substituição, escolha **Desbloquear** e tente novamente. Depois de uma falha do TPM num computador que executa trabalho, inicie aí sessão novamente no seu alojamento de código.

Se o armazenamento de segredos do seu computador estiver bloqueado, os Segredos mostram **Armazenamento bloqueado**, com **Desbloquear ou verificar novamente**.
Os pedidos continuam à espera até ele abrir.

Se os Segredos não conseguirem confirmar se algo ficou guardado, param até reiniciar o Infinitary. As Definições pedem que reinicie e não oferecem **Desbloquear ou verificar novamente**, porque desbloquear não os traz de volta.
Depois do reinício, os Segredos só mantêm o que foi guardado se o armazenamento de segredos o tiver aceitado.

No Linux, um armazenamento de segredos ainda sem porta-chaves mostra **Sem porta-chaves**, com **Configurar porta-chaves**. O sistema pede, no próprio computador Linux, a palavra-passe do novo porta-chaves. Escolha a palavra-passe com que inicia sessão, para que o porta-chaves abra sempre que o fizer.
Se não estiver disponível nem um armazenamento de segredos nem o TPM, os Segredos mostram **Sem armazenamento de segredos**. Instale o GNOME Keyring, ou ative o armazenamento de segredos no KWallet ou no KeePassXC, e prima **Verificar novamente**.
Um cartão que lhe pede que adicione um segredo mostra o mesmo passo em vez de **Guardar segredo**.

Se o seu imediato está num computador Linux sem ecrã, o pedido do próprio armazenamento de segredos não tem onde aparecer.
Se esse armazenamento for o GNOME Keyring, abra **Definições** e depois **Segredos** no computador a partir do qual controla o seu imediato. **Configurar porta-chaves** pede duas vezes a palavra-passe do novo porta-chaves, e **Desbloquear** pede a palavra-passe do porta-chaves.
Num telemóvel ou tablet, abra **Definições** e depois **Aprovações de Segredos**: aí é pedida a mesma palavra-passe, ou aparece a linha a executar nesse computador quando ele não tem armazenamento de segredos.
Antes de a palavra-passe sair do seu telemóvel ou tablet, o dispositivo confirma a sua identidade.
A palavra-passe vai uma única vez para o computador sem ecrã e não fica guardada em lado nenhum.
Com outro armazenamento de segredos, os Segredos dizem que só o ecrã desse computador o abre.
Se esse computador tiver um TPM a funcionar e ainda não tiver porta-chaves, o Infinitary usa o TPM, e não há nenhum porta-chaves para configurar.

Se o Infinitary já não conseguir ler o que guardou, os Segredos mostram **Recuperação necessária** e não permitem nenhum uso.
**Opções de recuperação** abre **Cópia de segurança e restauro**, para restaurar a partir de uma cópia de segurança.
**Recomeçar** apaga os segredos guardados, as decisões guardadas, as aprovações de dispositivos e os acessos temporários, e não pode ser anulado.
Pode confirmar **Restaurar da cópia de segurança** ou **Recomeçar** num Mac ou PC com Windows que aprova, se o seu imediato ainda conseguir verificar essa aprovação. Sem esse registo, é preciso confirmar no computador onde está o seu imediato.

## Sites com sessão iniciada {#signed-in-sites}

O fim da secção Segredos lista **Sites com sessão iniciada**: os sites em que iniciou sessão no navegador de uma tarefa.
Ficam no perfil do navegador desse computador, não no armazenamento protegido.
Num computador que não guarda segredos protegidos, os Segredos têm só esta lista.
Veja [O navegador da tripulação](/pt-pt/the-crews-browser/#signed-in-sites).

## Quando o seu imediato muda de computador {#when-your-first-mate-moves}

Antes da mudança, verifique se os seus Segredos também vão. Ao premir **Mudar agora**, confirme uma vez no computador que está a usar.
Pode ser o computador que o seu imediato deixa, ou um Mac ou PC com Windows configurado para aprovar usos de segredos. Use o Touch ID ou a sua palavra-passe num Mac, o Windows Hello no Windows, ou a sua palavra-passe no computador Linux que o seu imediato deixa.
Também pode mudar o seu imediato a partir de outra janela que não possa aprovar. Os seus Segredos ficam onde estão, a menos que o computador de destino já os guarde com a cópia que tem.
Quando confirma, os seus Segredos viajam selados, para que só o novo computador os possa abrir.
Se o porta-chaves desse computador estiver bloqueado quando o seu imediato arrancar nele, um cartão pede-lhe aí que o desbloqueie e prima **Tentar novamente**.
Os seus dispositivos que aprovam também vão, e um Mac que o seu imediato deixa passa a ser um deles.
As escolhas guardadas começam vazias no novo computador, e todos os segredos voltam a perguntar até os permitir num projeto ou os pôr aí em “Sempre permitido”.
Se não confirmar, o seu imediato fica onde está.
Um computador mais antigo, ou que não os consegue guardar, não recebe nenhum. Os seus segredos ficam então no computador que o seu imediato deixa, e volta a adicioná-los no novo.

Um computador que [mantém uma cópia do seu imediato](/pt-pt/your-other-computers/#keep-a-copy-on-another-computer) também pode guardar os seus segredos.
Escolha **Manter lá os Segredos** na lista **Pronto para assumir** desse computador, em Definições → **Dispositivos**, e confirme depois no próprio computador.
Se o seu imediato mais tarde mudar para lá, ou [começar a partir dessa cópia](/pt-pt/your-other-computers/#take-over), leva os valores consigo.
Se esse computador já guardar segredos próprios, um cartão pergunta-lhe aí que conjunto usar.
Não leva decisões guardadas nem dispositivos que aprovam, por isso cada uso volta a pedir a sua permissão e cada telemóvel é configurado de novo.

Veja também [Os seus outros computadores](/pt-pt/your-other-computers/#move-your-first-mate) e [O que sai do seu computador](/pt-pt/what-leaves-your-computer/#secrets).
