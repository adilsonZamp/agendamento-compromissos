# Sistema de Agendamento de Compromissos

MVP/prova de conceito acadêmica para a disciplina de Projetos Orientados a Objetos. A aplicação permite organizar compromissos em uma agenda pessoal, consultar horários livres, convidar participantes e acompanhar registros básicos de uso.

## Executar localmente

**Requisito:** Node.js 22.9 ou superior.

1. Extraia o projeto e abra a pasta `agendamento-compromissos` no terminal.
2. Copie `.env.example` para `.env`.
3. Execute:

```bash
npm start
```

4. Abra `http://localhost:3000` no navegador.

Não é necessário instalar dependências, configurar MySQL ou executar migrations manualmente. O projeto utiliza módulos nativos do Node.js e SQLite integrado ao runtime (`node:sqlite`). Na primeira inicialização, o banco e as tabelas são criados automaticamente na pasta `dados/`.

Para desenvolver com reinicialização automática:

```bash
npm run dev
```

Para executar os testes automatizados:

```bash
npm test
```

> O Node.js pode exibir um aviso informando que `node:sqlite` ainda é experimental na versão instalada. Isso é esperado e não impede a execução.

## Acesso de demonstração

A aplicação cria um usuário administrador na primeira inicialização:

| Campo | Valor padrão |
|---|---|
| E-mail | `admin@demo.local` |
| Senha | `Admin123!` |

Altere `ADMIN_EMAIL` e `ADMIN_PASSWORD` no `.env` **antes da primeira execução**. O usuário administrativo é criado somente quando o banco ainda não contém essa conta. Para recriar a base de demonstração, encerre o servidor e remova `dados/agendamentos.sqlite`.

Usuários comuns podem criar a própria conta pela tela inicial.

## Funcionalidades implementadas

- Cadastro, login e encerramento de sessão.
- Senhas armazenadas com hash `scrypt`; sessões persistidas com token aleatório armazenado em hash.
- Calendário semanal e mensal, com compromissos próprios e compromissos recebidos como convidado.
- Consulta de horários livres em intervalos de 30 minutos.
- Criação, consulta, reagendamento e cancelamento de compromissos.
- Validação de sobreposição de horários; a verificação e a gravação são executadas em transação SQLite.
- Histórico das alterações de horário e cancelamentos sem exclusão física do compromisso.
- Categorias pessoais para organizar a agenda.
- Convites por e-mail. Quando o participante já possui conta, o horário é reservado também na agenda dele, desde que não exista conflito.
- Registro simulado de notificações, incluindo resultado de sucesso ou falha.
- Indicadores básicos por período, disponíveis ao administrador.

## Regras simplificadas do MVP

- A agenda representa os compromissos de cada usuário; não há cadastro de profissionais, serviços ou disponibilidade de terceiros.
- A janela de atendimento demonstrativa é de **08:00 a 20:00**, no fuso `America/Sao_Paulo`.
- As durações disponíveis são 30, 60, 90 e 120 minutos.
- Os horários iniciam em intervalos de 30 minutos.
- Somente compromissos futuros podem ser reagendados ou cancelados.
- Um convidado pode visualizar o compromisso na própria agenda, mas somente o responsável pode alterar ou cancelar o registro.
- O banco é local, em arquivo SQLite, e foi dimensionado para uma demonstração de uso em um único processo.

## Notificações e convites

O envio de e-mail é **simulado**. O sistema registra destinatário, tipo de evento, canal, data e resultado, mas não envia mensagens reais. Essa decisão evita depender de contas SMTP ou de serviços externos na prova de conceito.

É possível simular uma falha de envio definindo `SIMULAR_FALHA_EMAIL=true` no `.env` e reiniciando o servidor. O compromisso continua salvo, e a falha aparece no registro de notificações.

Para convidados que ainda não possuem conta, o convite é registrado e a tentativa de envio fica marcada como simulada. O fluxo real de e-mail com link de cadastro não faz parte desta entrega.

## Estrutura do projeto

```text
agendamento-compromissos/
├── public/
│   ├── css/
│   ├── js/
│   └── index.html
├── src/
│   ├── aplicacao/servicos/       # Casos de uso e coordenação das regras
│   ├── apresentacao/             # Servidor HTTP, rotas, controladores e autenticação
│   ├── configuracao/             # Configuração e criação do banco
│   ├── dominio/                  # Entidades, política e validações de domínio
│   ├── infraestrutura/           # Repositórios, eventos e notificações
│   └── servidor.js               # Composição das dependências e inicialização
├── tests/                        # Testes automatizados
├── docs/                         # Decisões e rastreabilidade do MVP
├── dados/                        # Banco SQLite criado na primeira execução
├── .env.example
└── package.json
```

As classes são organizadas por responsabilidade e ficam em arquivos próprios. Os serviços recebem seus repositórios e colaboradores pelo construtor, evitando que regras de negócio dependam diretamente do servidor HTTP ou de SQL espalhado pelos controladores.

## Endpoints principais

| Método | Rota | Finalidade |
|---|---|---|
| `POST` | `/api/auth/cadastro` | Cadastrar usuário |
| `POST` | `/api/auth/entrar` | Iniciar sessão |
| `POST` | `/api/auth/sair` | Encerrar sessão |
| `GET` | `/api/auth/atual` | Consultar usuário autenticado |
| `GET` | `/api/compromissos` | Listar compromissos visíveis ao usuário |
| `GET` | `/api/disponibilidade?data=AAAA-MM-DD&duracao=60` | Consultar horários livres |
| `POST` | `/api/compromissos` | Criar compromisso |
| `PATCH` | `/api/compromissos/:id/reagendar` | Reagendar compromisso próprio |
| `PATCH` | `/api/compromissos/:id/cancelar` | Cancelar compromisso próprio |
| `GET`, `POST` | `/api/categorias` | Consultar e criar categorias |
| `GET` | `/api/convites` | Consultar convites enviados e recebidos |
| `GET` | `/api/notificacoes` | Consultar registros de notificação do usuário |
| `GET` | `/api/indicadores?inicio=AAAA-MM-DD&fim=AAAA-MM-DD` | Consultar indicadores (administrador) |

## Testes

A suíte usa o executor nativo `node:test` e banco SQLite em memória. Ela verifica hash de senha, validação da entidade, conflito de agenda, reagendamento com histórico, autorização de cancelamento e reserva de horário para participante convidado.

Os testes automatizados não equivalem à execução completa dos 21 casos planejados no documento de requisitos. Os cenários de interface, navegadores, concorrência com múltiplos processos e envio real de e-mail ainda exigem validação específica.
