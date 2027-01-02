---
title: Resolução de problemas
description: Problemas comuns no Infinitary, as palavras que a app mostra para cada um e o que fazer.
---

Cada problema abaixo começa com as palavras que o Infinitary lhe mostra.

## O Infinitary não responde {#infinitary-is-not-answering}

Espere enquanto os passos avançam. Após 30 segundos no mesmo passo ou 3 minutos no total, pode tentar reiniciar. Se isso falhar, experimente “Iniciar aqui”.
Se esta janela disser que a ligação local foi recusada após o arranque, verifique se o seu software de segurança permite que o Infinitary se ligue neste computador.
Num Mac, se esta janela disser que o seu imediato não conseguiu continuar em execução em segundo plano, prima “Iniciar aqui” para o executar nesta janela. Depois abra Definições do Sistema › Geral › Início de sessão e extensões e ative o Infinitary, se estiver desativado. Pode aparecer como Infinitary Labs, Inc.

“Copiar detalhes” inclui até 50 linhas do run.log. “Comunicar este problema” abre um rascunho para rever e enviar com uma conta do GitHub.
Verifique se há informações privadas nos logs copiados antes de os partilhar. O rascunho público no GitHub não inclui o log.

## Uma subscrição pede que inicie sessão novamente {#a-subscription-needs-you-to-sign-in-again}

Pode ver um cartão com o título “O seu imediato precisa que inicie sessão novamente”, ou uma subscrição em Definições → **Inteligência** que diz “inicie sessão novamente”.
O trabalho nessa subscrição espera: “O trabalho está em pausa até iniciar sessão novamente.”

1. Prima **Iniciar sessão** no cartão, ou abra Definições → **Inteligência**.
2. Inicie sessão nessa subscrição da forma que o seu fornecedor pedir.
3. O trabalho em espera continua automaticamente.

Uma tarefa executada noutro computador usa o início de sessão desse computador, por isso inicie sessão novamente para ele, por baixo do nome dele.

## O plafond do seu plano esgotou-se {#your-plans-allowance-ran-out}

O seu imediato mostra um cartão com o título “O seu imediato esgotou o plafond”.
Uma resposta a um tripulante nessa subscrição diz “Guardada, ainda não enviada”, com a altura em que o plafond renova.
O trabalho continua automaticamente assim que o plafond renovar.
Quando a renovação ainda está longe, o seu imediato pode continuar mais cedo o trabalho já começado, com outra conta ou outro modelo do mesmo nível.
Se preferir, diga-lhe que espere ou que lhe pergunte primeiro.

Para continuar mais cedo:

- Prima **Verificar o plafond novamente** se mudou alguma coisa do lado do seu fornecedor.
- Se nada tiver mudado, o cartão também oferece tentar novamente o seu fornecedor, como **Tentar o Claude novamente**. As suas palavras seguem uma vez e, se o plafond continuar esgotado, o imediato volta a ficar em pausa.
- Prima **Mover para** outro fornecedor, quando o cartão oferecer um.
- Peça ao seu imediato que passe o trabalho para outro modelo, ou [mude diretamente o modelo da tarefa](/pt-pt/tasks-and-crewmates/#switch-a-tasks-model).

Definições → **Inteligência** mostra quanto resta do plafond de cada plano e quando renova.
No Claude, no Codex e no OpenCode Go, **Continuar com créditos** permite que uma conta continue com os créditos configurados no seu fornecedor.

## O seu imediato não está a responder {#your-first-mate-is-not-answering}

Se uma mensagem ficou sem resposta, um cartão diz “O seu imediato não respondeu à sua mensagem”.
Prima **Perguntar outra vez** para a enviar mais uma vez, ou **Deixar estar**.

Se for o próprio fornecedor que não responde, um cartão diz que ele “não está a responder ao seu imediato neste momento”.
Prima **Tentar o Claude novamente**, ou o mesmo botão com o nome do seu fornecedor, ou **Abrir Definições** para escolher outra subscrição.
Quando um fornecedor tem um problema passageiro, a Atividade avisa, e a app volta a tentar automaticamente.

Se o seu fornecedor recusar o modelo do seu imediato três vezes da mesma forma, o seu imediato deixa de tentar, e o cartão avisa.
Prima **Mover para** com o nome de outro modelo da mesma conta, ou **Abrir Definições** para escolher um.
As suas mensagens ficam guardadas e são respondidas depois da mudança, e o modelo só muda quando premir.

## Um tripulante está à espera {#a-crewmate-is-waiting}

Uma tarefa que diz **À sua espera** tem um cartão para si.
Abra a tarefa, prima **Mostrar o cartão** e decida.

Outras palavras numa tarefa dizem o que a suspende:

- “À espera das verificações”: o tripulante espera pelas verificações do pull request dele.
- “A tentar novamente no fornecedor”: o fornecedor falhou, e a app volta a tentar automaticamente.
- “Bloqueada no fornecedor”: o fornecedor recusou o mesmo pedido três vezes, e o seu imediato está a escolher o que fazer.
- “Bloqueada por outra tarefa”: começa assim que essa tarefa terminar.
- “À espera enquanto outra tarefa está em curso”: esse Mac tem pouca memória e começa uma tarefa de cada vez. Esta começa automaticamente assim que a que lá está em curso fizer uma pausa ou terminar.
- “À espera de” e algo fora da app, como uma versão de outro projeto: uma parte de um plano aprovado começa quando isso chegar.

Uma tarefa na fila que só espera porque nenhum computador tem memória ou processadores livres suficientes oferece **Começar agora** no menu e no registo dela.
Pergunta uma vez, com o nome do computador e o que lhe falta, e depois inicia a tarefa lá mesmo assim.
Também pode dizer ao seu imediato que a inicie mesmo assim.

## As verificações falharam num pull request {#the-checks-failed-on-a-pull-request}

Quando as verificações falham, o tripulante que fez o pull request corrige o que falhou e traz uma nova versão.
Um cartão de merge oferece então **Fazer merge depois de corrigir os erros**.
Se o premir, o seu merge fica guardado: “O seu merge está à espera de uma correção: as verificações falharam.”
É feito assim que as verificações da correção passarem, ou o tripulante volta a perguntar-lhe num novo cartão se a correção tiver mudado o trabalho.
Há tarefas que fazem merge por iniciativa própria e correções abrangidas por uma das suas diretrizes permanentes. Nesses casos, mesmo que a correção tenha mudado o trabalho, o merge é feito assim que as verificações passarem, sem voltar a perguntar-lhe.

## Outro computador está fora de alcance {#another-computer-is-out-of-reach}

Uma janela noutro computador diz “Alterações desativadas até” o outro computador “voltar. Pode estar em suspensão ou noutra rede.”
Ou então: “O Infinitary está fechado em” e o nome desse computador.

1. Tire da suspensão o computador onde está o seu imediato e abra o Infinitary nele.
2. Ligue os dois computadores à mesma rede, ou à mesma rede privada.
3. Em Definições → **Dispositivos**, prima **Tentar novamente** na linha dele.

Se um computador que adicionou pelo endereço tiver um endereço novo, abra o menu dele, os três pontos na linha, e escolha **Alterar endereço**.
Num Mac, o macOS pode impedir o Infinitary de usar a rede local até alguém nesse Mac o permitir.
A linha dele oferece então **Adicionar pelo endereço**.
Veja [Os seus outros computadores](/pt-pt/your-other-computers/).

## Um computador aparece duas vezes {#a-computer-is-listed-twice}

Definições → **Dispositivos** mostra o mesmo nome duas vezes: uma linha ao alcance e outra fora de alcance, ainda com tarefas.
Isto acontece quando um computador que executa trabalho volta a ligar-se depois de o trabalho guardado dele ter sido eliminado, ou depois de uma instalação de raiz do Infinitary.
A linha ao alcance diz “Uma entrada anterior com este nome e utilizador está fora de alcance”.

1. Na linha ao alcance, prima **Continuar aqui as tarefas dessa entrada**.
2. Leia o que continua e o que fica para trás, e depois prima **Continuá-las**.
3. Cada tarefa continua a partir do último commit que chegou ao computador onde está o seu imediato.
   A linha anterior sai da sua lista quando todas as tarefas tiverem mudado.

Os commits posteriores a esse, as edições sem commit e os ficheiros nas pastas antigas das tarefas ficam com a entrada antiga.
Para uma linha fora de alcance sem correspondência, prima **Mover as tarefas para…** e escolha um computador.
Veja [O que elimina o seu trabalho guardado](/pt-pt/update-and-remove/#what-deletes-your-saved-work).

## A janela deixa de responder {#the-window-stops-answering}

Primeiro, espere um momento.
Se continuar bloqueada, saia do Infinitary e abra-o novamente.
As mensagens que o seu imediato ou um tripulante ainda não tinha acabado de tratar são retomadas quando o Infinitary abre.

## O Infinitary não conseguiu iniciar {#infinitary-could-not-start}

Depois de dois arranques interrompidos antes de o Infinitary acabar de iniciar, aparece um ecrã com o título “O Infinitary não conseguiu iniciar”.
O ecrã diz “Parou duas vezes antes de acabar de iniciar. O seu trabalho guardado não foi alterado.”

- **Tentar novamente** inicia o Infinitary mais uma vez.
- **Repor o Infinitary** recomeça como se tivesse acabado de o instalar.
  Pergunta primeiro, com **Manter tudo** para voltar atrás, e depois o seu computador confirma a sua identidade.
  Elimina tudo o que o Infinitary guarda no computador que está a usar, enquanto os projetos nas suas próprias pastas mantêm todos os ficheiros e commits.
- **Sair** fecha o ecrã, que volta a aparecer da próxima vez que o Infinitary iniciar.

Os ecrãs que o Infinitary mostra quando não consegue abrir o seu trabalho guardado também oferecem **Repor o Infinitary**.
Veja [Repor o Infinitary](/pt-pt/update-and-remove/#reset-infinitary) para saber o que é eliminado.

### Repor a partir de um terminal {#reset-from-a-terminal}

Quando não abre nenhuma janela, saia do Infinitary e execute isto num terminal:

```sh
infinitary reset
```

Num Mac, escreva `/Applications/Infinitary.app/Contents/MacOS/Infinitary` em vez de `infinitary`; para uma AppImage, escreva o caminho do ficheiro.
O seu computador confirma a sua identidade, e o comando responde “O Infinitary foi reposto. Da próxima vez, abre no ecrã de boas-vindas.”
Enquanto o Infinitary estiver aberto nesse computador, ou quando não confirma, o comando diz que nada foi reposto.

## O macOS faz perguntas sobre ficheiros ou pastas {#macos-asks-about-files-or-folders}

O macOS pode perguntar, no ecrã do próprio Mac, se o Infinitary pode abrir dados de outras apps ou uma pasta como Documentos.
Isto acontece quando um programa executado por um tripulante chega a ficheiros que o macOS protege.
O trabalho do Infinitary raramente precisa dos dados de outras apps, por isso **Não permitir** costuma ser a resposta certa a essa pergunta.

O programa espera até alguém responder nesse Mac.
Se ninguém estiver a usar esse Mac, o Infinitary termina o programa ao fim de dois minutos ou pouco mais e diz porquê ao tripulante, para que ele siga outro caminho.
O tripulante só lhe pergunta num cartão quando o trabalho dele precisa dessa pasta.
A tarefa diz “À espera do macOS”, com o Mac, o programa e o que ele quer ler.
No separador **Info** da tarefa, **Parar o comando** termina esse programa e não permite nada.
Noutro Mac, **Abrir a Partilha de ecrã** abre o ecrã desse Mac para poder responder, se ele permitir a Partilha de ecrã.
Definições → **Dispositivos** indica cada Mac com uma pergunta ainda à espera de resposta.

O Infinitary só vê estas perguntas numa conta de administrador.

## O Claude Code não está instalado {#claude-code-is-missing}

Para usar uma subscrição do Claude, instale primeiro o Claude Code nesse computador.
Sem ele, o Infinitary diz “O Claude Code não está instalado neste computador. Instale-o para usar o Claude aqui.”
Se a sua versão for demasiado antiga, indica a versão necessária e diz para executar `claude update`.
Noutro computador, é o próprio Claude Code que inicia sessão: faça-o lá uma vez, e o Infinitary usa esse início de sessão.

## Os comandos não chegam à rede através do seu proxy {#commands-cannot-reach-the-network-through-your-proxy}

O Infinitary usa o proxy com que é iniciado, como quando o abre a partir de um terminal onde `HTTPS_PROXY` está definido.
O seu imediato e os comandos que os tripulantes executam recebem então `HTTP_PROXY`, `HTTPS_PROXY`, `ALL_PROXY` e `NO_PROXY`, e os endereços do próprio computador são alcançados sem o proxy.
Os pedidos do próprio Infinitary só passam por ele quando também define `NODE_USE_ENV_PROXY=1`.
Para adicionar, mudar ou remover o proxy, prima **Parar** em Definições → **Geral**, encerre o Infinitary e volte a iniciá-lo com o proxy que quiser, ou sem nenhum.
**Abrir ao iniciar sessão** usa o proxy da última vez que o iniciou por si, se havia algum.
Outro computador que executa trabalho usa o proxy que lá estava definido quando foi adicionado.
Os comandos executados num contentor e o navegador da tripulação não usam este proxy.

## Se o problema continuar {#still-stuck}

Veja [Obter ajuda](/pt-pt/get-help/).
Diga o que fez, o que esperava e o que aconteceu em vez disso.
