# Decisões de implementação e rastreabilidade

## Recorte funcional

O documento do projeto define como escopo funcional do MVP a agenda semanal e mensal, a consulta e o cancelamento de agendamentos. Também registra requisitos de cadastro, autenticação, disponibilidade, notificações, métricas e convites. Esta implementação mantém o fluxo essencial e acrescenta reagendamento e convites simples para demonstrar as entidades e os relacionamentos previstos no modelo de classes.

A agenda foi tratada como agenda pessoal do usuário, conforme o modelo de classes e os casos de uso do documento. O cadastro de profissionais, serviços e suas disponibilidades foi deixado de fora para não transformar a prova de conceito em um sistema de gestão de prestadores.

## Rastreabilidade dos requisitos funcionais

| Requisito | Implementação no MVP | Limite conhecido |
|---|---|---|
| RF-01 — Cadastro | Formulário de cadastro com nome, e-mail único e senha | Sem recuperação de senha |
| RF-02 — Autenticação | Login, cookie de sessão HttpOnly e logout | Sessão local de sete dias; sem OAuth |
| RF-03 — Disponibilidade | Horários livres calculados a partir dos intervalos ocupados e da duração | Janela fixa de 08:00 a 20:00; não há escala de profissionais |
| RF-04 — Criar agendamento | Criação após validação do horário no servidor | Um responsável por compromisso |
| RF-05 — Consultar | Agenda própria e compromissos em que o usuário foi incluído | Sem pesquisa avançada ou paginação |
| RF-06 — Cancelar | Cancelamento lógico de compromisso futuro com motivo opcional | Apenas o responsável pode cancelar |
| RF-07 — Notificações | Registro de tentativa e resultado simulado | Não há SMTP nem envio real |
| RF-08 — Métricas | Registro de interações e painel administrativo por período | Indicadores básicos, sem exportação |
| RF-09 — Convidar | Convite por e-mail; participante cadastrado ocupa a agenda se não houver conflito | Para e-mail não cadastrado, o envio e o link de cadastro são simulados |

## Decisões técnicas para simplificar a execução

O documento sugere React + TypeScript, AdonisJS e MySQL. Para uma prova de conceito fácil de iniciar em laboratório, a implementação usa Node.js com módulos nativos, interface HTML/CSS/JavaScript e SQLite por meio de `node:sqlite`. Isso elimina a instalação de banco externo, o processo de build do front-end e dependências de terceiros.

A separação em camadas foi preservada: apresentação, aplicação, domínio e infraestrutura. Os controladores tratam HTTP; os serviços coordenam os casos de uso; as entidades validam dados e transições; os repositórios concentram SQL e transações.

## Conceitos de orientação a objetos demonstrados

- **Encapsulamento:** `Compromisso` concentra validações e transições de reagendamento e cancelamento.
- **SRP:** controladores, serviços, entidades e repositórios possuem responsabilidades distintas.
- **Repository:** classes de repositório isolam comandos e consultas ao SQLite.
- **DIP por injeção de dependência:** os serviços recebem repositórios, políticas e publicadores pelo construtor.
- **Observer / eventos:** `PublicadorEventos` notifica `OuvinteAgendamento` após criar, reagendar ou cancelar.
- **Factory:** `FabricaNotificadores` centraliza a criação do notificador simulado.

A implementação não introduz interfaces ou abstrações genéricas adicionais onde há somente uma implementação concreta, evitando estrutura sem benefício prático para o MVP.

## Integridade da agenda

Os intervalos são tratados como semiabertos: um compromisso ocupa do início até o fim, sem incluir o instante final. Assim, um compromisso que termina às 10:00 pode ser seguido por outro que começa às 10:00. A condição de conflito é `inicio_existente < fim_novo` e `fim_existente > inicio_novo`.

A verificação e a gravação inicial usam uma transação SQLite `BEGIN IMMEDIATE`. O reagendamento verifica o novo intervalo e grava o histórico e o novo horário na mesma transação. Um conflito retorna HTTP 409 e não altera o horário anterior.

## Limitações conhecidas

- Notificações e convites externos são simulados; não há envio real de e-mail, SMS ou WhatsApp.
- Não há sincronização com calendários externos ou aplicativo nativo.
- O fuso da operação está fixado em `America/Sao_Paulo` (UTC-03:00).
- Não existe administração de profissionais, serviços, permissões configuráveis ou reprocessamento de notificações.
- O armazenamento SQLite local é adequado à demonstração de um único processo, não a uma implantação multi-instância.
- O painel de indicadores é restrito ao usuário `ADMIN` criado para demonstração.
