---
title: Atualizar e remover o Infinitary
description: Como cada tipo de instalação recebe uma nova versão estável e como remover o Infinitary sem perder o seu trabalho guardado.
---

O Infinitary procura uma nova versão estável de poucas em poucas horas.
Procurar não descarrega nada, e nada é instalado até o escolher.
Uma atualização mantém o seu trabalho guardado.
Uma atualização que inicie no Infinitary espera até que a mensagem ou a resposta que está a escrever ou a ditar seja enviada ou apagada.

## Quando sai uma versão nova {#when-a-new-version-is-out}

Aparece um botão redondo com uma seta para baixo no canto superior direito da janela.
Pare o ponteiro sobre ele para ler “Atualização disponível” e o número da nova versão, e prima-o para ver o que fazer a seguir.
Definições → **Geral** mostra o mesmo, em **Versão**.

Para procurar por iniciativa própria, use qualquer uma destas opções:

- **Procurar atualizações** em **Versão**, em Definições → **Geral**.
- **Procurar atualizações** na pesquisa de comandos.
- Num Mac, **Procurar atualizações…** no menu Infinitary.

O que fazer a seguir depende de como instalou o Infinitary.

## Uma cópia para Mac da página de descargas {#a-mac-copy-from-the-downloads-page}

1. Prima **Atualizar e reiniciar**.
2. O Infinitary descarrega a nova versão e verifica a soma de verificação e a assinatura da Apple.
3. Guarda o trabalho da sua tripulação.
   O trabalho em curso acaba primeiro o que está a executar, por isso nada se perde.
4. O Infinitary reinicia na nova versão e retoma o trabalho que a atualização pôs em pausa.

Enquanto espera pelo trabalho em curso, **Atualizar mais tarde** deixa a atualização para quando a voltar a escolher.
O seu trabalho continua.

Se ainda houver trabalho em curso ao fim de 2 minutos, o Infinitary para-o onde está e atualiza-se.
Esse trabalho continua depois de reiniciar.

Se o Infinitary não tiver conseguido acabar de reiniciar, o botão diz **Reiniciar**.
Prima-o novamente quando o trabalho em curso parar.

O Infinitary só se atualiza a si próprio a partir de Aplicações.
Se estiver a ser executado a partir da imagem de disco, arraste-o para Aplicações, ejete a imagem de disco e abra a cópia que está em Aplicações.

## Uma cópia para Mac do Homebrew {#a-mac-copy-from-homebrew}

Uma cópia que instalou com o Homebrew atualiza-se através do Homebrew.
O aviso mostra o comando, com **Copiar comando**:

```sh wrap
brew update && brew upgrade --cask infinitary-labs/tap/infinitary
```

Execute-o no Terminal.
O Homebrew fecha o Infinitary enquanto o substitui, por isso volte a abrir o Infinitary quando terminar.

## Linux {#linux}

- **Ubuntu, Debian, Fedora e openSUSE**, a partir do pacote .deb ou .rpm: prima **Instalar**.
  O Infinitary descarrega a nova versão, verifica-a, guarda o trabalho da sua tripulação, pede a sua palavra-passe e depois volta a iniciar.
  Para que deixe de pedir a sua palavra-passe, assinale uma vez **A partir de agora, instalar atualizações sem palavra-passe** ao lado de **Instalar**.
  A sua palavra-passe só é pedida dessa vez, e as atualizações seguintes instalam-se sem palavra-passe, também a partir de outro computador e num computador que adicionou.
  Num computador sem ecrã, execute uma vez, num terminal desse computador, a linha que Definições → **Geral** mostra em **Versão**, com **Copiar linha**.
  **Desativar**, em **Versão**, volta a pedir a palavra-passe a partir da próxima atualização, e remover o Infinitary remove a permissão.
- **Uma AppImage**: prima **Instalar**.
  O Infinitary substitui o ficheiro AppImage pela nova versão e volta a iniciar, sem palavra-passe.
  Tem de poder alterar a pasta em que a AppImage está.
- **Arch, Omarchy e NixOS** atualizam-se através do seu próprio gestor de pacotes.
  O aviso mostra o comando, com **Copiar comando**; execute-o num terminal.
  No NixOS, só mostra um comando para uma cópia no seu próprio perfil do Nix.
  Para uma cópia que a sua configuração do Nix instala, diz para substituir lá a receita e voltar a compilar; depois, abra novamente o Infinitary.
  [Atualizar](/pt-pt/a-computer-with-no-screen/#update-it) tem os passos para o NixOS.

Se não for possível concluir a instalação, nada muda e o trabalho da sua tripulação continua.
O aviso mostra então um comando que instala a mesma versão manualmente.

## Windows {#windows}

1. Prima **Atualizar e reiniciar**.
2. O Infinitary descarrega o novo instalador, verifica a soma de verificação dele e guarda o trabalho da sua tripulação.
3. O Infinitary fecha, o instalador substitui-o e o Infinitary volta a abrir na nova versão.

Se não for possível concluir a instalação, nada muda e o trabalho da sua tripulação continua.

## Estável ou alfa {#stable-or-alpha}

Definições → **Geral** tem uma linha **Canal de atualização** em **Versão** numa cópia para Mac da página de descargas, no Windows e, no Linux, a partir do pacote .deb ou .rpm ou de uma AppImage.
**Estável** segue as versões publicadas, e **Alfa** inclui versões antecipadas.
Mudar de canal nunca instala uma versão mais antiga: numa alfa mais recente do que a última estável, **Estável** espera pela próxima estável.
Uma cópia do Homebrew, Arch, Omarchy ou NixOS segue o canal que o seu pacote instalou.

## Os seus outros computadores e o seu telemóvel {#your-other-computers-and-your-phone}

Um computador que adicionou atualiza-se a partir do computador onde está o seu imediato.
Quando se liga com uma versão mais antiga, recebe automaticamente a versão desse computador.
O trabalho que tem em curso é guardado primeiro e continua depois.
Quando não consegue atualizar-se automaticamente, por exemplo quando a atualização pede lá uma palavra-passe, um cartão pergunta-lhe.
Um computador Ubuntu ou Fedora cujas atualizações se instalam sem palavra-passe, como descrito acima em Linux, atualiza-se automaticamente.
Até ser atualizado, uma tarefa que precise lá da versão mais recente espera: fica aberta, a Atividade diz uma vez que está à espera da atualização desse computador, e continua automaticamente quando ela estiver feita.
Em Definições → **Dispositivos**, um computador com outra versão mostra **Igualar** na sua linha.
Prima-o para pôr esse computador na versão do computador onde está o seu imediato, seja ela mais recente ou mais antiga.

A app aberta num computador que controla o seu imediato segue a mesma versão.
Quando é mais antiga, obtém essa versão automaticamente e reinicia nela quando ninguém a estiver a usar lá.
A linha desse computador em Definições → **Dispositivos** diz até onde já chegou, e **Atualizar app** obtém a versão de imediato.
As palavras escritas lá e ainda não enviadas adiam o reinício até serem enviadas ou apagadas.
Uma cópia do Homebrew executa a sua atualização do Homebrew quando o Homebrew oferece essa versão, e uma AppImage substitui o seu ficheiro.
Num PC com Windows, o trabalho mantém a sua própria cópia do Infinitary, separada da app instalada, desde a primeira atualização; a app executa depois o seu instalador, que deixa esse trabalho em execução.
Quando essa app não consegue atualizar-se automaticamente, como uma cópia de um pacote .deb ou .rpm, que pede uma palavra-passe, a linha dela e um cartão dizem o que fazer lá.

Num computador que controla o seu imediato, as atualizações começam no computador onde está o seu imediato, já que todos os outros computadores seguem depois a versão dele.
No fim de Definições → **Geral**, a área de atualização abre com a linha desse computador, marcada **Imediato**: a versão dele, em que ponto está a atualização e quando procurou pela última vez.
**Procurar atualizações**, ao lado, procura agora para esse computador, tal como **Procurar atualizações** na pesquisa de comandos, **Procurar atualizações…** no menu Infinitary e o botão redondo no canto superior direito.
Quando ele tem uma atualização pronta, prima **Atualizar** seguido do nome dele.
O Infinitary procura mais uma vez e depois pergunta primeiro: indica a versão, os computadores que o seguem e o trabalho em curso que termina antes do reinício, e diz que alguém tem de estar junto desse computador se a nova versão não iniciar.
Enquanto esse trabalho é guardado, **Atualizar mais tarde** deixa a atualização para depois.
Por baixo, uma linha para cada um dos seus outros computadores mostra a versão e até onde já a seguiu. O computador em que está tem a marca **Este computador**, e um computador que precise de si junto dele oferece **Abrir Dispositivos**.
No computador em que está, **Canal de atualização** define o canal do computador onde está o seu imediato, que todos os outros computadores seguem.
O computador em que está nunca oferece nem instala uma versão mais recente do que a do computador onde está o seu imediato.
O seu telemóvel também pode procurar essa atualização e iniciá-la, depois de lhe perguntar.
Veja [Os seus outros computadores](/pt-pt/your-other-computers/) e [iPhone e iPad](/pt-pt/iphone-and-ipad/).

## Remover o Infinitary {#remove-infinitary}

Remover a app deixa o seu trabalho guardado no lugar, por isso, se voltar a instalar o Infinitary, continua de onde parou.
Se o computador de onde o remove executa trabalho para outro, prima primeiro **Sair** em Definições → **Dispositivos**.

- **Uma cópia para Mac da página de descargas**: feche o Infinitary e mova-o de Aplicações para o Lixo.
- **Uma cópia para Mac do Homebrew**: execute `brew uninstall --cask infinitary` no Terminal.
  Nunca acrescente `--zap`: elimina o seu trabalho guardado.
- **Linux**: remova o pacote com o instalador de software ou o gestor de pacotes com que o instalou.
  No caso de uma AppImage, elimine o ficheiro.
- **Windows**: nas Definições do Windows → **Aplicações** → **Aplicações instaladas**, escolha **Desinstalar** no menu do Infinitary.

O seu trabalho guardado fica em `~/Library/Application Support/infinitary` num Mac, em `~/.config/infinitary` no Linux e em `%APPDATA%\infinitary` no Windows.

### O que elimina o seu trabalho guardado {#what-deletes-your-saved-work}

Estas ações eliminam essa pasta, e o que o Infinitary lá guardava vai com ela:

- `brew uninstall --zap`.
- Uma app de desinstalação que também remova os ficheiros de suporte de uma app.
- Mover a própria pasta para o Lixo, ou eliminá-la.
- **Repor o Infinitary**, que existe para recomeçar do zero: veja [Repor o Infinitary](#reset-infinitary).

Num computador que executa trabalho para outro, essa pasta guarda a chave do próprio computador, as suas cópias de trabalho e os ficheiros das suas tarefas.
Sem ela, o computador volta a ligar-se como uma entrada nova, e o trabalho que ainda não tinha trazido fica perdido.
Veja [Um computador aparece duas vezes](/pt-pt/troubleshooting/#a-computer-is-listed-twice).

## Repor o Infinitary {#reset-infinitary}

**Repor o Infinitary**, uma linha em Definições → **Geral**, deixa o Infinitary no computador que está a usar tal como estava logo depois de instalado, e mantém a app.
Elimina tudo o que o Infinitary guarda nesse computador, incluindo tarefas, inícios de sessão, Segredos, definições e dispositivos emparelhados.
Os projetos nas suas próprias pastas mantêm todos os ficheiros e commits.
Para limpar só as tarefas, use **Eliminar dados das tarefas**, a linha acima dela.

1. Prima **Repor**.
   O Infinitary diz o que elimina e quantas tarefas abertas param.
2. Prima **Repor o Infinitary**, ou **Manter tudo** para não mudar nada.
3. Confirme a sua identidade da forma que o seu computador pedir, por exemplo com Touch ID ou com a sua palavra-passe.
4. O Infinitary fecha e depois abre no ecrã de boas-vindas, como se tivesse acabado de ser instalado.

Um computador que executa trabalho para outro sai desse outro computador como parte da reposição.
Num computador que controla o seu imediato, a linha repõe o Infinitary nos dois computadores: nesse e no computador onde está o seu imediato.
Se esse computador não responder, nada é reposto em nenhum dos dois.

Quando o Infinitary não consegue abrir, ainda o pode repor: veja [O Infinitary não conseguiu iniciar](/pt-pt/troubleshooting/#infinitary-could-not-start).
