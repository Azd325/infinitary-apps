---
title: Um computador sem ecrã
description: Inicie o Infinitary com um comando num servidor Linux ou noutro computador que ninguém usa diretamente, para que o seu imediato viva lá, e controle-o a partir do seu Mac, computador Linux ou PC com Windows.
---

O seu imediato pode viver num computador que ninguém usa diretamente, como um servidor Linux que aluga ou tem em casa.
Aí, o Infinitary é executado sem janela, iniciado por um comando.
Controla o seu imediato a partir de outro computador: um Mac, um computador Linux ou um PC com Windows.

São quatro passos no computador sem ecrã e depois dois no seu outro computador:

1. Instalar o Infinitary lá.
2. Iniciá-lo com um comando.
3. Deixar entrar o seu outro computador.
4. Criar um link.
5. Colar o link no Infinitary do seu outro computador.
6. Ligar uma subscrição a partir do seu outro computador.

O Infinitary também pode fazer esta configuração por si.
Na primeira abertura no seu outro computador, escolha **Outro computador** e escreva o endereço que usa com SSH para o computador sem ecrã, como `you@vps`.
Veja [Configurar noutro computador](/pt-pt/first-launch/#set-it-up-on-another-computer).
Esta página faz a mesma configuração à mão, com comandos.
Para a fazer com um iPhone, iPad ou telemóvel Android e sem outro computador, veja [Configurar só com um telemóvel](#set-it-up-with-only-a-phone).

## Do que precisa {#what-you-need}

- **Um computador Linux com processador x64 ou ARM64 e systemd**, como Ubuntu ou Fedora.
  No Ubuntu 24.04 ou 26.04 e no Fedora, o pacote traz tudo o resto de que o Infinitary precisa lá.
- **Uma conta comum lá, não a root.**
  Inicie sessão nessa conta por SSH para cada um dos passos abaixo.
- **Uma rede em que estejam os dois computadores.**
  Os seus outros computadores não o conseguem alcançar pela internet, por isso ponha os dois computadores na mesma rede privada, como o Tailscale, a menos que partilhem uma rede local.
- **O Infinitary no seu outro computador, ainda não configurado.**
  Liga-se ao seu imediato a partir da primeira abertura.
  Se já configurou lá um imediato, veja [Se o seu outro computador já tem um imediato](#if-your-other-computer-already-has-a-first-mate).
- **Uma subscrição de IA.**
  Inicia sessão nela a partir do seu outro computador, no final.
  Pode instalar o Claude Code a partir do seu outro computador, em Definições → Inteligência.

## 1. Instalar o Infinitary {#1-install-infinitary}

Na [página de descargas](https://getinfinitary.com/pt-pt/downloads/#linux), copie o link do pacote para o sistema desse computador.
Depois, no computador sem ecrã, descarregue-o e instale-o.
No Ubuntu:

```sh
curl -LO <the link you copied>
sudo apt install ./infinitary-*.deb
```

No Fedora, instale o .rpm da mesma forma, com `sudo dnf install ./infinitary-*.rpm`.
O pacote também instala o git e o Xvfb, de que o Infinitary precisa para funcionar lá.

No NixOS, instale-o a partir da configuração do seu sistema.
Copie o link da receita do Nix nessa página e depois guarde a receita ao lado da sua configuração:

```sh
sudo curl -L -o /etc/nixos/infinitary.nix <the link you copied>
```

Adicione o pacote a essa configuração e depois execute `sudo nixos-rebuild switch`:

```nix
environment.systemPackages = [ (pkgs.callPackage ./infinitary.nix { }) ];
```

A receita também traz o git e o Xvfb.
Se a sua configuração for um flake num repositório git, execute antes `git add` na receita, porque o Nix só lê os ficheiros que o git conhece.

Noutro sistema Linux x64 ou ARM64, descarregue a AppImage e permita a sua execução com `chmod +x`.
Precisa do git, do Xvfb e do FUSE 2 instalados, e de bibliotecas que um computador de secretária tem e que muitas vezes faltam num servidor, como o GTK 3.
Onde esta página diz `infinitary`, escreva antes o caminho do ficheiro AppImage.

## 2. Iniciar {#2-start-it}

Com a conta que deve executar o seu imediato, execute:

```sh
infinitary start-at-boot
```

O Infinitary arranca agora, sem janela, e novamente sempre que essa conta iniciar sessão.
O comando diz onde pode ler as mensagens do Infinitary.

Para que continue a funcionar depois de terminar a sessão, e para que arranque sempre que o computador arrancar, o comando pode também mostrar uma linha para um administrador executar uma vez:

```sh
sudo loginctl enable-linger <your account>
```

Enquanto essa linha não for executada, o Infinitary para cerca de dez segundos depois de terminar a sessão.

Depois de se ligar, também encontra este comando em **Definições → Dispositivos**, se o computador ainda precisar de permissão para arrancar antes do início de sessão.
Escolha **Executar por SSH** para o executar a partir da sua janela, com sessão iniciada através de uma chave SSH ou da palavra-passe dessa conta.

Para verificar se o Infinitary está em execução, use `infinitary status`.

Se o Infinitary disser que precisa do Xvfb, instale o Xvfb com o gestor de software do seu sistema e depois execute o comando novamente.
Se disser que o computador não tem systemd para este utilizador, `infinitary help run` mostra outras formas de o iniciar.

## 3. Deixar entrar o seu outro computador {#3-let-your-other-computer-in}

O seu outro computador alcança o Infinitary pela porta 47623.
Se houver uma firewall ativada lá, abra essa porta uma vez.
Com a ufw, como no Ubuntu:

```sh
sudo ufw allow 47623/tcp
```

Com a firewalld, como no Fedora:

```sh wrap
sudo firewall-cmd --permanent --add-port=47623/tcp && sudo firewall-cmd --reload
```

## 4. Criar um link {#4-make-a-link}

```sh
infinitary link
```

Mostra um link, com as palavras “Paste this link into Infinitary on your other computer, at its first launch.”
O link funciona uma vez, durante dez minutos.
Execute o comando novamente para obter um novo.

## 5. Ligar-se a partir do seu outro computador {#5-join-from-your-other-computer}

1. Abra o Infinitary no seu outro computador pela primeira vez.
   O seu imediato pergunta onde deve viver.
2. Escolha **Um que já está em execução**.
3. Escolha **Colar o link**, cole o link e prima **Continuar**.
4. O Infinitary pergunta uma vez se quer controlar o seu imediato a partir daí.
   Prima **Controlar a partir daqui**.

O seu outro computador mostra agora o seu imediato.
Os cartões, as tarefas e a conversa dele ficam no computador sem ecrã.

Em vez de um link, pode escolher **Ligar-se pelo endereço**, também em **Um que já está em execução**, e escrever o endereço com que inicia sessão nesse computador por SSH, como `you@vps`.
O Infinitary pede então automaticamente um link ao Infinitary que está em execução lá.
A partir de um PC com Windows, esse computador tem de aceitar a sua chave SSH, porque um PC com Windows não pede palavra-passe.

## 6. Ligar uma subscrição {#6-connect-a-subscription}

A janela mostra então “Ligue uma para o seu imediato em” e o nome desse computador, e “O início de sessão é feito a partir daqui.”
Escolha o seu fornecedor e inicie sessão da forma que ele pedir, no computador em que está.
Quando uma subscrição pode responder, a caixa de mensagem abre e o seu imediato está pronto.
Também a pode ligar a partir de um iPhone, iPad ou telemóvel Android que controle este imediato; veja [Definições no telemóvel](/pt-pt/iphone-and-ipad/#settings-on-the-phone).
Veja [Primeira abertura](/pt-pt/first-launch/#connect-a-subscription).

## Configurar só com um telemóvel {#set-it-up-with-only-a-phone}

Pode executar os comandos por SSH e controlar o seu imediato a partir da app Infinitary num iPhone, iPad ou telemóvel Android.
Por agora, um passo ainda precisa, uma só vez, da janela de outro computador: ligar uma subscrição.

1. Instale o Infinitary e inicie-o, como nos passos 1 e 2 acima, com a linha do administrador se o comando mostrar uma.
2. Ponha o computador na sua rede Tailscale, para que o telemóvel o alcance a partir de qualquer lugar:

   ```sh
   infinitary tailscale on
   ```

   O comando mostra a página de início de sessão do Tailscale como um link e como um código para ler.
   Inicie lá sessão com uma conta gratuita do Tailscale, e o comando diz quando o computador já está na rede.
   Salte este passo se o computador já usar a app Tailscale, ou se o seu telemóvel estiver sempre na mesma rede local.
3. Crie um código para o seu telemóvel:

   ```sh
   infinitary link --phone
   ```

   Por cima do código, avisa-o quando um telemóvel noutra rede não consegue alcançar o computador.
   Por baixo, indica o que mais falta: uma firewall para abrir ou o arranque com o computador para configurar.
4. Instale o Infinitary no seu telemóvel, escolha **Ler o código** e leia-o.
   Se o telemóvel não conseguir alcançar o computador, prima **Ativar o Tailscale nesta app** e inicie sessão com a mesma conta do Tailscale, ou use a app Tailscale.
5. Ligue uma subscrição a partir da janela de outro computador, uma só vez: siga aí os passos 4 a 6 acima.
   Depois pode remover esse computador.
6. De volta ao telemóvel, envie ao seu imediato uma mensagem com o que quer que seja feito e o endereço do repositório do seu projeto.
   Ele adiciona o projeto e inicia a sua primeira tarefa.

Assim que houver uma subscrição ligada, o seu telemóvel envia mensagens, responde a cartões, aprova merges, segue tarefas e liga o Google.
Isto ainda precisa da janela de um computador: adicionar ou renovar uma subscrição, iniciar sessão no GitHub ou noutro alojamento de código, ligar as outras integrações e confirmar o primeiro dispositivo que pode aprovar segredos.

Num Mac ou num PC com Windows que ninguém usa diretamente, os mesmos comandos funcionam com o caminho completo da app em vez de `infinitary`:

- **Num Mac**, escreva `/Applications/Infinitary.app/Contents/MacOS/Infinitary`.
  Arranca quando a sua conta inicia sessão, por isso ative o início de sessão automático dessa conta em Definições do Sistema → Utilizadores e grupos.
  O macOS só oferece o início de sessão automático com o FileVault desativado; com o FileVault ativado, é a palavra-passe que escreve quando o Mac arranca que inicia a sessão da conta.
- **Num PC com Windows**, no PowerShell, escreva `& "$env:LOCALAPPDATA\Programs\Infinitary\Infinitary.exe"`.
  Só funciona enquanto a sua conta tiver a sessão iniciada, por isso inicie sessão depois de cada reinício e bloqueie o ecrã em vez de terminar a sessão.

## Se o seu outro computador já tem um imediato {#if-your-other-computer-already-has-a-first-mate}

Depois de uma subscrição responder num computador, este já não mostra a primeira abertura.
Para manter esse imediato e também controlar o do computador sem ecrã, abra Definições → **Dispositivos** e, em **Adicionar outro imediato**, escolha **Colar o link** ou **Ligar-se pelo endereço**.
Veja [Manter vários imediatos](/pt-pt/your-other-computers/#keep-several-first-mates).

Para ter um só imediato, mude antes o que tem para o computador sem ecrã:

1. Adicione o computador sem ecrã a ele, como em [Adicionar um computador](/pt-pt/your-other-computers/#add-a-computer).
2. Na linha desse computador, ative [Executa o seu imediato](/pt-pt/your-other-computers/#move-your-first-mate).

As tarefas, os cartões e a conversa dele vão também.
Volta a iniciar sessão lá nas suas subscrições, e os [Segredos](/pt-pt/secrets/) ficam no computador de onde ele sai.

## Atualizar {#update-it}

Instale o novo pacote da mesma forma que no passo 1.
O Infinitary de lá deteta a nova versão, termina e volta a arrancar nela automaticamente.

No NixOS, guarde a nova receita por cima da antiga, como no passo 1, e execute `sudo nixos-rebuild switch`.
Depois execute novamente `infinitary start-at-boot`: até o fazer, a versão antiga continua em execução nesse computador.

Para permitir atualizações sem palavra-passe de um pacote do Ubuntu ou do Fedora, escolha **Executar por SSH** ao lado do comando, na linha de atualização do seu imediato.
Reveja a conta, o endereço e o comando, introduza a palavra-passe de administrador e escolha **Executar comando**.
Também pode executar isto uma vez nesse computador:

```sh
sudo /opt/infinitary/resources/updater/infinitary-allow-updates on
```

`infinitary help run` mostra a mesma linha.
A partir daí, **Atualizar** nesse computador instala a nova versão sem perguntar nada lá, e um computador que tenha adicionado atualiza-se automaticamente.

## Parar {#stop-it}

```sh
infinitary start-at-boot --off
```

Isto para o Infinitary lá e impede que volte a arrancar.
O trabalho guardado do seu imediato fica nesse computador.

## Quando algo corre mal {#when-something-goes-wrong}

Se os Segredos ainda estiverem bloqueados quando o seu imediato arrancar no Linux, aparece um cartão em todas as janelas.
Até os desbloquear, a tripulação não pode usar os segredos guardados, os inícios de sessão das Integrações nem as chaves do Google e de MCP.
Com o GNOME Keyring, introduza a palavra-passe do porta-chaves no cartão, mesmo a partir de outro computador.
Num telemóvel ou tablet, prima **Desbloquear** no aviso por baixo da caixa de mensagem e escreva aí a palavra-passe.
Com o KWallet ou o KeePassXC, desbloqueie o armazenamento no próprio computador Linux.
O cartão desaparece de todas as janelas assim que os Segredos abrirem.

- **`infinitary link` diz “Infinitary is not running here, as this user.”**
  Inicie-o como no passo 2, com a mesma conta, e depois crie o link novamente.
- **Diz “Infinitary here controls your first mate on another computer.”**
  Esse computador já se ligou a outro imediato; crie antes o link nesse outro computador.
- **O seu outro computador não consegue alcançar o endereço do link.**
  Verifique se os dois computadores estão na mesma rede privada e se a porta 47623 está aberta, como no passo 3.
- **O Infinitary parou e não sabe porquê.**
  `infinitary status` diz porque parou da última vez, e o log indicado por `infinitary start-at-boot` diz o resto.
- **Uma tarefa está à espera do macOS num Mac que ninguém usa diretamente.**
  O macOS pergunta no ecrã desse Mac, e a tarefa indica a pergunta.
  Veja [O macOS faz perguntas sobre ficheiros ou pastas](/pt-pt/troubleshooting/#macos-asks-about-files-or-folders).

Veja também [Os seus outros computadores](/pt-pt/your-other-computers/) e [Resolução de problemas](/pt-pt/troubleshooting/).
