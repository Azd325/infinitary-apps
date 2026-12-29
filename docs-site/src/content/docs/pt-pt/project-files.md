---
title: Ficheiros do projeto
description: Guarde as automações, os manuais, os painéis e algumas das definições de um repositório ao lado do código, numa pasta .infinitary, para que todos os que trabalham nele os partilhem.
---

Um repositório pode guardar algumas das suas próprias definições, as suas automações, os seus manuais e os seus painéis ao lado do código, numa pasta `.infinitary` na raiz.
Todos os que adicionam o repositório ao Infinitary passam a partilhar essas definições, automações, manuais e painéis, e uma alteração neles passa por revisão e merge como qualquer outra.
O Infinitary lê a pasta apenas a partir do ramo predefinido do repositório, por isso uma edição noutro ramo, ou ainda sem commit, não muda nada.
Um ficheiro pode descrever uma definição, uma automação, um manual ou um painel, mas nunca aprova nada por si: uma automação, um manual ou um painel novo espera que o ative.

## A pasta {#the-folder}

```
.infinitary/
  settings.json
  rules/
    weekly-tidy.json
    weekly-tidy.md
  runbooks/
    release/
      runbook.json
      firstmate.md
  panels/
    deploys/
      manifest.json
      panel.tsx
```

- `settings.json` define as definições do próprio repositório.
- Cada automação é um par de ficheiros em `rules`: um ficheiro `.json` com o nome e quando é executada, e um ficheiro `.md` com a instrução.
- Cada pasta em `runbooks` é um manual do projeto.
- Cada pasta em `panels` é um painel do projeto.

O Infinitary não lê nenhum outro ficheiro da pasta, e indica na página do projeto o nome de qualquer outro que lá encontre.
Todos os ficheiros são opcionais, e cada ficheiro fora de `runbooks` e `panels` contém no máximo 64 KB de texto.

## Definições {#settings}

`settings.json` pode definir quatro das definições da página de um projeto em **Definições → Projetos**.
Cada uma é opcional:

```json
{
  "$schema": "https://docs.getinfinitary.com/schemas/project-settings.schema.json",
  "scope": "The website and its blog.",
  "rigor": "reviewed",
  "requireChecks": true,
  "workingBranch": "staging"
}
```

- `scope` é o **Âmbito** do projeto: o trabalho que lhe pertence, tal como o seu imediato o lê, com 4000 caracteres no máximo.
- `rigor` é o seu **Cuidado**: `quick`, `standard` ou `reviewed`, para **Rápido**, **Padrão** ou **Cuidadoso**.
  As tarefas novas do projeto começam com este cuidado.
- `requireChecks` é **Exigir verificações nos pull requests**.
  `false` diz que o repositório não executa verificações nos seus pull requests, por isso o merge das alterações é feito sem esperar por verificações.
- `workingBranch` é o seu **Ramo de trabalho**: o ramo de onde parte e para onde vai o trabalho novo.
  O próprio ficheiro continua a ser lido do ramo predefinido.

Uma definição que o ficheiro indica aparece na página do projeto com o ficheiro e a versão de onde veio, e só muda no ficheiro.
Uma definição que o ficheiro deixa de fora continua a poder ser mudada por si nas Definições, e remover uma definição do ficheiro repõe o valor que as Definições guardaram.
Num projeto com vários repositórios, o ficheiro de cada repositório define só as definições desse repositório.

## Automações {#automations}

Cada automação consiste em dois ficheiros com o mesmo nome, a sua chave: letras minúsculas e números em palavras unidas por hífenes, como `weekly-tidy`, com 64 caracteres no máximo.

`rules/weekly-tidy.json` indica o nome, com 80 caracteres no máximo, e quando é executada:

```json
{
  "$schema": "https://docs.getinfinitary.com/schemas/project-rule.schema.json",
  "name": "Weekly tidy",
  "when": {
    "kind": "weekly",
    "days": ["monday"],
    "times": ["09:00"],
    "timeZone": "Europe/Berlin"
  }
}
```

`rules/weekly-tidy.md` é a instrução, tal como o seu imediato a recebe:

```md
List the tasks in this project that waited over a week.
Say which ones to drop.
```

`when` aceita um de quatro tipos, os mesmos agendamentos que **Configuração** oferece, exceto **Quando algo acontece**:

| Tipo | Campos | Exemplo |
| --- | --- | --- |
| `every` | `minutes`, pelo menos 15 | `{ "kind": "every", "minutes": 60 }` |
| `daily` | `times` e um `timeZone` opcional | `{ "kind": "daily", "times": ["09:00", "17:30"] }` |
| `weekly` | `days`, `times` e um `timeZone` opcional | `{ "kind": "weekly", "days": ["monday", "thursday"], "times": ["08:00"] }` |
| `once` | `at`, uma data e hora com a diferença horária | `{ "kind": "once", "at": "2027-03-01T09:00:00+01:00" }` |

- As horas usam o formato de 24 horas, como `"17:30"`, e duas horas do mesmo dia têm de ter pelo menos 15 minutos entre si.
- Os dias escrevem-se em inglês e em minúsculas, de `"sunday"` a `"saturday"`.
- `timeZone` é um nome como `"America/New_York"`.
  Sem ele, uma automação diária ou semanal é executada no fuso horário do computador onde está o seu imediato.

O Infinitary lista cada automação em **Definições → Automação** com o ficheiro e a versão de onde veio.
Uma automação nova começa como rascunho e só é executada depois de a ativar, como qualquer outra (veja [Ativar](/pt-pt/automation/#turn-it-on)).
**Configuração** mostra o nome, as horas e a instrução, mas não os edita: mude antes os ficheiros.
Pode, ainda assim, pô-la em pausa e retomá-la.
Para a eliminar, remova os dois ficheiros do ramo predefinido.

## Manuais {#runbooks}

Cada pasta em `runbooks`, como `runbooks/release/`, é um manual do projeto em que o repositório está.
Escreve-se como qualquer manual que faça (veja [Criar os seus](/pt-pt/runbooks/#make-your-own)): um `runbook.json` cujo `id` é o nome da pasta, e os ficheiros que ele indica.
Uma pasta de manual contém no máximo 400 ficheiros e 8 MB.
Um repositório traz no máximo 20 manuais.

Um manual de um repositório orienta apenas o seu próprio projeto, por isso o `runbook.json` não pode indicar `wakes`, `offers`, `startsOff`, `projects` nem `naming`.
Pode indicar um manual incluído em `replaces`: enquanto o seu estiver ativado, esse manual incluído não orienta ninguém neste projeto, mas continua a orientar os seus outros projetos.
Os painéis que indica aparecem neste projeto enquanto o manual estiver ativado, e o cartão dele diz o que cada um lê e faz.

Um manual novo chega desativado e não orienta ninguém.
Ative-o em **Definições → Manuais**, em **Dos seus projetos**, e escolha **Adicionar** no cartão que indica o repositório, a versão, o que o manual alcança e qualquer manual incluído que desative.
O Infinitary guarda uma cópia dessa versão, e só a cópia orienta alguém: o seu imediato e a tripulação das tarefas deste projeto.

## Painéis {#panels}

Cada pasta em `panels`, como `panels/deploys/`, é um painel do projeto em que o repositório está.
Contém um `manifest.json` e um `panel.tsx`, como qualquer painel adicionado, sem `name` nem `version`, já que o repositório é o seu autor e cada commit é uma versão.
Uma pasta de painel não pode conter um `server.ts`: um painel de um projeto não executa código próprio no Infinitary, e a pasta é indicada na página do projeto.
Um repositório traz no máximo 20 painéis, e o nome de uma pasta são palavras em minúsculas unidas por hífenes.

Um painel novo chega desativado e não aparece em lado nenhum.
Ative-o em **Definições → Painéis**, em **Dos seus projetos**, e escolha **Adicionar** no cartão que indica o repositório e a versão. O cartão diz também o que o painel lê, que serviços alcança, se move tarefas e que definições muda.
O Infinitary guarda uma cópia dessa versão, mostra-a só neste projeto e mantém o que aceitou.
Veja [Painéis dos seus projetos](/pt-pt/panels/#panels-from-your-projects) para saber como ele aparece.

## Quando uma alteração entra em vigor {#when-a-change-takes-effect}

- Uma alteração cujo merge foi feito pelo Infinitary entra em vigor assim que está no ramo predefinido. Tanto faz que tenha clicado no cartão de merge ou que o merge tenha sido feito sem lhe perguntar, como o permitam as definições do projeto ou uma diretriz.
  Se chegar ao ramo predefinido a partir do seu ramo de trabalho num único commit de squash, espera antes por **Aplicar**.
  Também espera por **Aplicar** se o alojamento do projeto fez merge de um push posterior à aprovação do merge.
- Qualquer outra alteração espera, como uma cujo merge foi feito por outra pessoa fora do Infinitary, ou que chegou por push direto ao ramo predefinido.
  A página do projeto, ou a da automação, mostra **Antes**, **Depois** e **Aplicar**, e mantém o que aprovou até escolher **Aplicar**.
- Quando adiciona um repositório cuja pasta já define algo, as definições esperam por **Aplicar**, as automações chegam como rascunhos e os manuais chegam desativados.
- Um manual segue a mesma regra: uma alteração à sua espera mostra cada ficheiro alterado em **Dos seus projetos**, em **Definições → Manuais**, com **Antes**, **Depois** e **Aplicar**. A versão que adicionou continua a orientar até escolher **Aplicar**.
- Um painel segue a mesma regra, desde que a nova versão não leia nem faça mais do que aquilo que aceitou.
  Uma versão que pede mais nunca entra em vigor por um merge: a versão que adicionou continua a aparecer, o ponto dela diz que uma versão mais recente pede mais, e **Permitir**, ali ou em **Definições → Painéis**, volta a mostrar o cartão.
- Mover um repositório para outro projeto desativa lá os seus manuais e painéis até os adicionar novamente. Remover o repositório para-os de imediato e apaga os dados guardados dos painéis.

Antes de fazer merge de uma alteração à pasta, o cartão de merge diz o que o merge faz, como “O merge define o cuidado deste repositório como Cuidadoso.”

## O que fica nas Definições {#what-stays-in-settings}

Um ficheiro nunca pode ativar uma automação, aprovar trabalho nem alargar o que alguém pode fazer.
Ficam nas Definições as etiquetas, **Para onde vão as alterações**, **Perguntar antes de fazer merge**, **Mostrar uma nota quando o merge é feito sem lhe perguntar**, **Cartões de decisão**, o limite de custo, os segredos, o computador em que um projeto é executado e **Executa dentro de**.
Um ficheiro que indique um destes não é usado, e a página do projeto diz que definição tentou mudar.

## Quando um ficheiro tem um problema {#when-a-file-has-a-problem}

Um ficheiro que o Infinitary não consegue usar é indicado na página do projeto em **Definições → Projetos**, com a versão que o Infinitary leu. É o caso de um que não é JSON válido, indica uma definição desconhecida, é um ficheiro de automação sem o seu par, tem uma instrução vazia ou repete a automação mais vezes do que de 15 em 15 minutos.
O seu imediato também o avisa numa nota, uma vez por cada versão com um problema.
Um problema só retém o seu próprio ficheiro: uma automação mantém a última versão aplicada, as definições mantêm a delas, e tudo o resto na pasta continua a aplicar-se.

## Verificar um ficheiro enquanto o escreve {#check-a-file-as-you-write-it}

Um editor que entenda JSON Schema, como o Visual Studio Code, verifica um ficheiro e sugere os campos quando o ficheiro indica o seu esquema em `$schema`:

- `https://docs.getinfinitary.com/schemas/project-settings.schema.json` para `settings.json`
- `https://docs.getinfinitary.com/schemas/project-rule.schema.json` para o ficheiro `.json` de cada automação
- `https://docs.getinfinitary.com/schemas/project-runbook.schema.json` para o `runbook.json` de cada manual

## A seguir {#next}

- [Projetos](/pt-pt/projects/): adicione um projeto e escolha como é feito o merge das alterações.
- [Automação](/pt-pt/automation/): execute uma instrução num horário definido.
