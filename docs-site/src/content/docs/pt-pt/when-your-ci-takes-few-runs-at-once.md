---
title: Quando o seu CI aceita poucas execuções de cada vez
description: Como limitar as execuções das verificações de um projeto ao que os executores aguentam, nos próprios ficheiros de CI, e como o Infinitary lê uma execução que espera nessa fila.
---

Cada tripulante que faz push de um ramo, e cada lote de alterações que aprovou, inicia uma execução das verificações do seu projeto.
Quando o seu CI tem poucos executores, essas execuções podem acumular-se e atrasar-se umas às outras.
O Infinitary não impõe um limite próprio: o limite está nos ficheiros de CI do seu projeto, onde o seu CI o aplica a todos, incluindo às pessoas.
Esta página dá-lhe as linhas para GitHub Actions, GitLab CI e Bitbucket Pipelines.

## Como o Infinitary lê uma execução em espera {#how-infinitary-reads-a-waiting-run}

Uma execução que o seu CI suspende até outra terminar aparece como à espera na fila do seu CI, não como em execução.
Dizem-no a linha de verificações da tarefa, as Verificações do cartão de merge, o painel Lotes e o que a tripulação lê, com o tempo que já esperou, como “à espera na fila do seu CI há 40 min”.
A alteração de um tripulante é acompanhada durante duas horas enquanto as verificações estão em execução.
O tempo que a execução espera enquanto outra do mesmo projeto está em curso não conta para essas duas horas. Assim, uma fila longa não termina o acompanhamento antes de a execução começar.
Quando não há mais nada do projeto em execução, a espera conta como habitualmente. Uma execução em que nenhuma máquina chega a pegar termina na mesma o acompanhamento ao fim de duas horas, e o tripulante é informado de que ela nunca começou.
Todos os acompanhamentos terminam 24 horas depois de começarem, por muito que a execução espere.
Quando um acompanhamento termina antes de as verificações acabarem, o tripulante é informado de quanto tempo a execução esperou na fila, à parte do tempo que esteve em curso.
Nos lotes nada muda: formam-se, são executados e fazem merge como antes, e a execução de um lote espera pela sua vez na mesma fila.

## GitHub Actions {#github-actions}

Adicione um bloco `concurrency` ao workflow que executa as suas verificações.
O primeiro grupo para uma versão substituída do mesmo ramo: quando um tripulante volta a fazer push, a execução da versão mais antiga é cancelada.
O segundo grupo, no job, deixa passar uma execução pesada de cada vez e mantém as outras à espera, por ordem.
Os lotes usam ramos cujos nomes começam por `infinitary-batch/`, por isso um lote tem um lugar próprio e nunca espera atrás da execução de uma tarefa.
Se [der um nome aos ramos dos lotes](#name-your-batches-branches), escreva aqui esse nome.

```yaml
concurrency:
  # stop a replaced version of the same branch
  group: ci-${{ github.workflow }}-${{ github.event_name }}-${{ github.head_ref || github.ref }}
  cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}
jobs:
  test:
    concurrency:
      # one heavy run at a time; the batch in its own place
      group: heavy-${{ startsWith(github.head_ref || github.ref_name, 'infinitary-batch/') && 'batch' || 'other' }}
      queue: max
```

Escreva o nome do seu ramo predefinido no lugar de `main`, para que uma execução nele nunca seja cancelada.
Com `queue: max`, até 100 execuções esperam num grupo e começam pela ordem em que chegaram.
Para ter uma execução de cada vez, sem um lugar reservado para os lotes, dê ao grupo do job um nome fixo, como `heavy`.
Uma execução cancelada sai da fila, e a seguinte começa.
Estas linhas foram executadas tal como estão num repositório de teste: as execuções de um grupo esperaram e depois começaram por ordem, a execução de um lote começou logo, e um push mais recente cancelou a versão mais antiga.

### Manter queue: max num grupo partilhado {#keep-queue-max-on-a-shared-group}

Sem `queue: max`, o GitHub só mantém uma execução à espera num grupo: uma execução em espera mais recente cancela a mais antiga.
O Infinitary lê uma verificação cancelada como falhada, por isso a execução de um lote cancelada desta forma suspende esse lote até ser executada outra vez.

## GitLab CI {#gitlab-ci}

Marque os jobs como interrompíveis e deixe que um novo commit os cancele, para que uma versão substituída pare.
Um `resource_group` deixa executar um job do grupo de cada vez, e os outros esperam.
Uma regra no workflow dá aos lotes um grupo próprio.

```yaml
workflow:
  auto_cancel:
    on_new_commit: interruptible
  rules:
    - if: $CI_COMMIT_BRANCH =~ /^infinitary-batch\//
      variables:
        RUN_PLACE: batch
    - when: always
      variables:
        RUN_PLACE: other
default:
  interruptible: true
test:
  resource_group: heavy-$RUN_PLACE
```

Um job à espera do seu grupo aparece como à espera na fila do seu CI, tal como um pipeline criado ou pendente.
Para iniciar os jobs em espera pela ordem em que chegaram, defina o modo de processamento do grupo de recursos para o mais antigo primeiro, através da API do GitLab.
Estas linhas seguem a documentação do GitLab e não foram executadas num projeto de teste.

## Bitbucket Pipelines {#bitbucket-pipelines}

Um `concurrency-group` num step deixa executar um step do grupo de cada vez em todo o repositório, e os outros esperam.
Dê aos steps dos ramos `infinitary-batch/` um grupo próprio.

```yaml
pipelines:
  default:
    - step:
        name: Test
        concurrency-group: heavy-other
        script:
          - ./run-tests
  branches:
    "infinitary-batch/**":
      - step:
          name: Test
          concurrency-group: heavy-batch
          script:
            - ./run-tests
```

Um pipeline cujos steps ainda não começaram aparece como à espera na fila do seu CI.
Os ficheiros do Bitbucket não têm nenhuma chave que pare uma versão substituída de um ramo, por isso o pipeline de uma versão mais antiga mantém o seu lugar até terminar ou até alguém o parar.
Estas linhas seguem a documentação do Bitbucket e não foram executadas num repositório de teste.

## Dar um nome aos ramos dos lotes {#name-your-batches-branches}

Para dar aos ramos dos lotes um nome seu, abra o projeto em **Definições → Projetos** e escreva-o em **Nome do ramo dos lotes**, como `acme/batch-`.
O lote seguinte recebe então um ramo como `acme/batch-1a2b3c4d`; um lote já aberto mantém o dele.

Quando guarda, a app procura o nome antigo nos ficheiros do seu projeto. Se os seus ficheiros de verificação o indicarem, ainda nada é guardado, e a escolha é sua:

- **Adicionar primeiro `acme/batch-`**: um tripulante acrescenta o nome novo ao lado do antigo, e os lotes mantêm o nome antigo até ser feito o merge dessa alteração.
- **Usar já**: o lote seguinte recebe o nome novo, e as verificações que só começam com o antigo não são executadas nele.

O tripulante também lê as regras fora dos seus ficheiros a que consegue chegar, como um conjunto de regras de ramos, e pergunta-lhe antes de mudar uma; um padrão no Jenkins ou noutro serviço de verificações tem de ser mudado por si.
Depois de ser feito o merge de um lote com o nome novo, com as verificações dele aprovadas, e quando já nada usar o nome antigo, uma segunda alteração retira o nome antigo, para que a aprove.
No GitHub, no GitLab e no Bitbucket Cloud, uma verificação que foi executada no último lote e não começa no primeiro lote com um nome novo, ou que é saltada nele, deixa esse lote suspenso, e o lote indica qual é.
Isto não abrange o Bitbucket Data Center, nem os resultados que outro serviço de CI envia ao GitLab ou ao Bitbucket.

## Pedir ao imediato {#ask-the-first-mate}

O imediato pode adicionar estas linhas por si. Peça-lhe que limite as execuções das verificações do seu projeto a uma de cada vez, ou ao que os seus executores aguentam. Ele edita o ficheiro de CI numa alteração que depois revê e de que faz merge.
Para orientações sobre as execuções que um tripulante inicia por iniciativa própria, como não executar todos os testes para uma alteração pequena, escreva-as no `AGENTS.md` ou no `CLAUDE.md` do seu projeto, que todos os tripulantes leem.
Os lotes e os pushes da própria app não leem esses ficheiros; o limite do ficheiro de CI abrange-os.

## A seguir {#next}

- [Projetos](/pt-pt/projects/): adicione um projeto e escolha como se faz o merge das alterações.
- [Ficheiros do projeto](/pt-pt/project-files/): mantenha as definições de um projeto ao lado do código.
