import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { BancoDados } from '../src/configuracao/BancoDados.js';
import { configuracao } from '../src/configuracao/Configuracao.js';
import { ErroAplicacao } from '../src/dominio/erros/ErroAplicacao.js';
import { DataHorario } from '../src/dominio/servicos/DataHorario.js';
import { AutenticacaoService } from '../src/aplicacao/servicos/AutenticacaoService.js';
import { DisponibilidadeService } from '../src/aplicacao/servicos/DisponibilidadeService.js';
import { CompromissoService } from '../src/aplicacao/servicos/CompromissoService.js';
import { ConviteService } from '../src/aplicacao/servicos/ConviteService.js';
import { IndicadorService } from '../src/aplicacao/servicos/IndicadorService.js';
import { CriptografiaSenha } from '../src/aplicacao/servicos/CriptografiaSenha.js';
import { UsuarioRepositorio } from '../src/infraestrutura/repositorios/UsuarioRepositorio.js';
import { SessaoRepositorio } from '../src/infraestrutura/repositorios/SessaoRepositorio.js';
import { CategoriaRepositorio } from '../src/infraestrutura/repositorios/CategoriaRepositorio.js';
import { CompromissoRepositorio } from '../src/infraestrutura/repositorios/CompromissoRepositorio.js';
import { AgendaRepositorio } from '../src/infraestrutura/repositorios/AgendaRepositorio.js';
import { ConviteRepositorio } from '../src/infraestrutura/repositorios/ConviteRepositorio.js';
import { NotificacaoRepositorio } from '../src/infraestrutura/repositorios/NotificacaoRepositorio.js';
import { InteracaoRepositorio } from '../src/infraestrutura/repositorios/InteracaoRepositorio.js';
import { FabricaNotificadores } from '../src/infraestrutura/notificacoes/FabricaNotificadores.js';
import { OuvinteAgendamento } from '../src/infraestrutura/eventos/OuvinteAgendamento.js';
import { PublicadorEventos } from '../src/infraestrutura/eventos/PublicadorEventos.js';
import { AutenticacaoMiddleware } from '../src/apresentacao/middlewares/AutenticacaoMiddleware.js';
import { AutenticacaoController } from '../src/apresentacao/controladores/AutenticacaoController.js';
import { CompromissoController } from '../src/apresentacao/controladores/CompromissoController.js';
import { CategoriaController } from '../src/apresentacao/controladores/CategoriaController.js';
import { ConviteController } from '../src/apresentacao/controladores/ConviteController.js';
import { IndicadorController } from '../src/apresentacao/controladores/IndicadorController.js';
import { CategoriaService } from '../src/aplicacao/servicos/CategoriaService.js';
import { Roteador } from '../src/apresentacao/Roteador.js';

const senha = 'SenhaSegura123';
const dataFutura = (dias = 10) => new Date(Date.now() + dias * 24 * 60 * 60_000).toISOString().slice(0, 10);
const dataPassada = (dias = 10) => new Date(Date.now() - dias * 24 * 60 * 60_000).toISOString().slice(0, 10);

function criarAmbiente() {
    const banco = new BancoDados(':memory:');
    const usuarioRepositorio = new UsuarioRepositorio(banco.conexao);
    const sessaoRepositorio = new SessaoRepositorio(banco.conexao);
    const categoriaRepositorio = new CategoriaRepositorio(banco.conexao);
    const compromissoRepositorio = new CompromissoRepositorio(banco.conexao);
    const agendaRepositorio = new AgendaRepositorio(banco.conexao);
    const conviteRepositorio = new ConviteRepositorio(banco.conexao);
    const notificacaoRepositorio = new NotificacaoRepositorio(banco.conexao);
    const interacaoRepositorio = new InteracaoRepositorio(banco.conexao);
    const autenticacaoService = new AutenticacaoService(usuarioRepositorio, sessaoRepositorio, categoriaRepositorio, interacaoRepositorio);
    const conviteService = new ConviteService(usuarioRepositorio, compromissoRepositorio, conviteRepositorio);
    const publicadorEventos = new PublicadorEventos();
    const ouvinte = new OuvinteAgendamento(agendaRepositorio, new FabricaNotificadores(notificacaoRepositorio));
    for (const tipo of ['COMPROMISSO_CRIADO', 'COMPROMISSO_REAGENDADO', 'COMPROMISSO_CANCELADO']) {
        publicadorEventos.inscrever(tipo, evento => ouvinte.executar(evento));
    }
    const compromissoService = new CompromissoService(
        compromissoRepositorio, agendaRepositorio, categoriaRepositorio, conviteService, interacaoRepositorio, publicadorEventos
    );
    const disponibilidadeService = new DisponibilidadeService(agendaRepositorio);
    const indicadorService = new IndicadorService(banco.conexao, usuarioRepositorio, interacaoRepositorio);
    const controladores = {
        autenticacao: new AutenticacaoController(autenticacaoService, sessaoRepositorio),
        compromisso: new CompromissoController(compromissoService, disponibilidadeService),
        categoria: new CategoriaController(new CategoriaService(categoriaRepositorio)),
        convite: new ConviteController(conviteRepositorio, notificacaoRepositorio, conviteService),
        indicador: new IndicadorController(indicadorService)
    };
    const roteador = new Roteador(controladores, new AutenticacaoMiddleware(sessaoRepositorio, usuarioRepositorio));
    const usuario = criarUsuario(usuarioRepositorio);
    return {
        banco, usuarioRepositorio, sessaoRepositorio, categoriaRepositorio, compromissoRepositorio,
        agendaRepositorio, conviteRepositorio, notificacaoRepositorio, interacaoRepositorio,
        autenticacaoService, conviteService, compromissoService, disponibilidadeService, indicadorService,
        roteador, usuario
    };
}

function criarUsuario(repositorio, nome = 'Pessoa Teste', email = `${randomUUID()}@teste.local`, perfil = 'USUARIO') {
    return repositorio.criar({ nome, email, senhaHash: CriptografiaSenha.gerarHash(senha), perfil });
}

function dadosCompromisso(data = dataFutura(), hora = '09:00', emailsConvidados = []) {
    return { titulo: 'Compromisso de teste', data, hora, duracao: 60, emailsConvidados };
}

function criarRegistroCompromisso(usuarioId, inicio, fim, status = 'CONFIRMADO') {
    const agora = new Date().toISOString();
    return {
        id: randomUUID(), usuarioId, categoriaId: null, titulo: 'Compromisso de teste', descricao: null,
        inicio, fim, local: null, status, dataCriacao: agora, dataAtualizacao: agora
    };
}

async function iniciarApi(ambiente) {
    const servidor = http.createServer((req, res) => ambiente.roteador.tratar(req, res));
    await new Promise(resolve => servidor.listen(0, '127.0.0.1', resolve));
    const base = `http://127.0.0.1:${servidor.address().port}`;
    return {
        base,
        fechar: async () => {
            servidor.closeAllConnections();
            await new Promise((resolve, reject) => servidor.close(erro => erro ? reject(erro) : resolve()));
        }
    };
}

async function requisitar(base, caminho, { metodo = 'GET', cookie, corpo } = {}) {
    const resposta = await fetch(`${base}${caminho}`, {
        method: metodo,
        headers: {
            ...(cookie ? { cookie } : {}),
            ...(corpo !== undefined ? { 'content-type': 'application/json' } : {})
        },
        ...(corpo !== undefined ? { body: JSON.stringify(corpo) } : {})
    });
    return { resposta, dados: await resposta.json() };
}

async function autenticarApi(base, email) {
    const { resposta, dados } = await requisitar(base, '/api/auth/entrar', {
        metodo: 'POST', corpo: { email, senha }
    });
    assert.equal(resposta.status, 200);
    return resposta.headers.get('set-cookie').split(';')[0];
}

test('CT-01 — cadastro válido persiste usuário e somente o hash da senha', () => {
    const a = criarAmbiente();
    try {
        const resultado = a.autenticacaoService.cadastrar({ nome: 'Ana Exemplo', email: 'ana@teste.local', senha });
        const salvo = a.usuarioRepositorio.buscarPorEmail('ana@teste.local');
        const registro = a.banco.conexao.prepare('SELECT senha_hash FROM usuario WHERE id = ?').get(salvo.id);
        assert.equal(resultado.usuario.id, salvo.id);
        assert.equal(salvo.nome, 'Ana Exemplo');
        assert.notEqual(registro.senha_hash, senha);
        assert.equal(CriptografiaSenha.conferir(senha, registro.senha_hash), true);
    } finally { a.banco.fechar(); }
});

test('CT-02 — cadastro recusa e-mail repetido sem diferenciar maiúsculas', () => {
    const a = criarAmbiente();
    try {
        a.autenticacaoService.cadastrar({ nome: 'Ana', email: 'ana@teste.local', senha });
        assert.throws(() => a.autenticacaoService.cadastrar({ nome: 'Outra Ana', email: 'ANA@TESTE.LOCAL', senha }),
            erro => erro instanceof ErroAplicacao && erro.status === 409 && erro.codigo === 'EMAIL_EM_USO');
        assert.equal(a.banco.conexao.prepare('SELECT COUNT(*) AS total FROM usuario WHERE lower(email) = lower(?)').get('ana@teste.local').total, 1);
    } finally { a.banco.fechar(); }
});

test('CT-03 — cadastro sem campos ou com e-mail inválido não cria conta', () => {
    const a = criarAmbiente();
    try {
        const cenarios = [
            [{ email: 'novo@teste.local', senha }, /nome/i],
            [{ nome: 'Pessoa', senha }, /e-mail/i],
            [{ nome: 'Pessoa', email: 'pessoa@teste.local' }, /senha/i],
            [{ nome: 'Pessoa', email: 'invalido', senha }, /e-mail/i]
        ];
        for (const [dados, mensagem] of cenarios) {
            assert.throws(() => a.autenticacaoService.cadastrar(dados), erro => erro instanceof ErroAplicacao && mensagem.test(erro.message));
        }
        assert.equal(a.usuarioRepositorio.contar(), 1);
    } finally { a.banco.fechar(); }
});

test('CT-04 — autenticação válida gera sessão que acessa recurso protegido', async () => {
    const a = criarAmbiente();
    const api = await iniciarApi(a);
    try {
        const cookie = await autenticarApi(api.base, a.usuario.email);
        const { resposta, dados } = await requisitar(api.base, '/api/auth/atual', { cookie });
        assert.equal(resposta.status, 200);
        assert.equal(dados.usuario.id, a.usuario.id);
        assert.match(cookie, /^sessao=.+/);
    } finally { await api.fechar(); a.banco.fechar(); }
});

test('CT-05 — credenciais inválidas negam acesso com mensagem genérica', async () => {
    const a = criarAmbiente();
    const api = await iniciarApi(a);
    try {
        const emailInexistente = await requisitar(api.base, '/api/auth/entrar', { metodo: 'POST', corpo: { email: 'inexistente@teste.local', senha } });
        const senhaIncorreta = await requisitar(api.base, '/api/auth/entrar', { metodo: 'POST', corpo: { email: a.usuario.email, senha: 'SenhaErrada123' } });
        assert.equal(emailInexistente.resposta.status, 401);
        assert.equal(senhaIncorreta.resposta.status, 401);
        assert.deepEqual(emailInexistente.dados, senhaIncorreta.dados);
        assert.equal(emailInexistente.dados.erro, 'E-mail ou senha inválidos.');
    } finally { await api.fechar(); a.banco.fechar(); }
});

test('CT-06 — logout invalida o token de sessão', async () => {
    const a = criarAmbiente();
    const api = await iniciarApi(a);
    try {
        const cookie = await autenticarApi(api.base, a.usuario.email);
        const logout = await requisitar(api.base, '/api/auth/sair', { metodo: 'POST', cookie, corpo: {} });
        const atual = await requisitar(api.base, '/api/auth/atual', { cookie });
        assert.equal(logout.resposta.status, 200);
        assert.match(logout.resposta.headers.get('set-cookie'), /Max-Age=0/);
        assert.equal(atual.resposta.status, 401);
    } finally { await api.fechar(); a.banco.fechar(); }
});

test('CT-07 — consulta de disponibilidade retorna horários compatíveis com a duração', () => {
    const a = criarAmbiente();
    try {
        const horarios = a.disponibilidadeService.consultar(a.usuario.id, dataFutura(), 90);
        assert.ok(horarios.length > 0);
        assert.ok(horarios.every(item => new Date(item.fim) - new Date(item.inicio) === 90 * 60_000));
        assert.ok(horarios.every(item => item.horario >= '08:00' && item.horario <= '18:30'));
    } finally { a.banco.fechar(); }
});

test('CT-08 — disponibilidade exclui sobreposições e permite horários adjacentes', () => {
    const a = criarAmbiente();
    try {
        const data = dataFutura();
        const inicio = DataHorario.criarIso(data, '09:00');
        const fim = DataHorario.criarIso(data, '10:00');
        a.compromissoRepositorio.criar(criarRegistroCompromisso(a.usuario.id, inicio, fim));
        const horarios = a.disponibilidadeService.consultar(a.usuario.id, data, 60);
        assert.ok(!horarios.some(item => item.horario === '09:00' || item.horario === '08:30' || item.horario === '09:30'));
        assert.ok(horarios.some(item => item.horario === '08:00'));
        assert.ok(horarios.some(item => item.horario === '10:00'));
    } finally { a.banco.fechar(); }
});

test('CT-09 — criação salva compromisso confirmado vinculado ao responsável', () => {
    const a = criarAmbiente();
    try {
        const criado = a.compromissoService.criar(a.usuario, dadosCompromisso());
        const salvo = a.compromissoRepositorio.buscarCompromissoDoResponsavel(criado.id, a.usuario.id);
        assert.ok(salvo);
        assert.equal(salvo.usuario_id, a.usuario.id);
        assert.equal(salvo.data_hora_inicio, DataHorario.criarIso(criado.data_hora_inicio.slice(0, 10), '09:00'));
        assert.equal(salvo.status, 'CONFIRMADO');
    } finally { a.banco.fechar(); }
});

test('CT-10 — tentativa de criar horário ocupado é recusada sem gravar duplicata', () => {
    const a = criarAmbiente();
    try {
        const data = dataFutura();
        a.compromissoService.criar(a.usuario, dadosCompromisso(data, '09:00'));
        assert.throws(() => a.compromissoService.criar(a.usuario, dadosCompromisso(data, '09:30')),
            erro => erro instanceof ErroAplicacao && erro.status === 409 && erro.codigo === 'HORARIO_OCUPADO');
        assert.equal(a.banco.conexao.prepare('SELECT COUNT(*) AS total FROM compromisso').get().total, 1);
    } finally { a.banco.fechar(); }
});

test('CT-11 — usuário consulta somente seus compromissos e obtém detalhes do próprio registro', () => {
    const a = criarAmbiente();
    try {
        const criado = a.compromissoService.criar(a.usuario, dadosCompromisso());
        const lista = a.compromissoService.listar(a.usuario, {});
        const detalhes = a.agendaRepositorio.buscarPorId(criado.id, a.usuario.id);
        assert.equal(lista.length, 1);
        assert.equal(lista[0].id, criado.id);
        assert.equal(detalhes.titulo, criado.titulo);
        assert.equal(detalhes.papel, 'RESPONSAVEL');
    } finally { a.banco.fechar(); }
});

test('CT-12 — API não expõe compromisso de outra conta nem possui rota de detalhe público', async () => {
    const a = criarAmbiente();
    const outro = criarUsuario(a.usuarioRepositorio);
    const criado = a.compromissoService.criar(a.usuario, dadosCompromisso());
    const api = await iniciarApi(a);
    try {
        const cookieOutro = await autenticarApi(api.base, outro.email);
        const lista = await requisitar(api.base, '/api/compromissos', { cookie: cookieOutro });
        const detalhe = await requisitar(api.base, `/api/compromissos/${criado.id}`, { cookie: cookieOutro });
        assert.equal(lista.resposta.status, 200);
        assert.equal(lista.dados.compromissos.length, 0);
        assert.equal(JSON.stringify(lista.dados).includes(criado.id), false);
        assert.equal(detalhe.resposta.status, 404);
        assert.equal(JSON.stringify(detalhe.dados).includes(criado.titulo), false);
    } finally { await api.fechar(); a.banco.fechar(); }
});

test('CT-13 — cancelamento futuro preserva o registro e libera o horário', () => {
    const a = criarAmbiente();
    try {
        const criado = a.compromissoService.criar(a.usuario, dadosCompromisso());
        const cancelado = a.compromissoService.cancelar(a.usuario, criado.id, 'Mudança de planos');
        assert.equal(cancelado.status, 'CANCELADO');
        assert.ok(cancelado.data_cancelamento);
        assert.equal(a.compromissoRepositorio.temConflito(a.usuario.id, criado.data_hora_inicio, criado.data_hora_fim), false);
        assert.equal(a.banco.conexao.prepare('SELECT COUNT(*) AS total FROM compromisso WHERE id = ?').get(criado.id).total, 1);
    } finally { a.banco.fechar(); }
});

test('CT-14 — compromisso passado não pode ser cancelado nem ter status alterado', () => {
    const a = criarAmbiente();
    try {
        const inicio = DataHorario.criarIso(dataPassada(), '09:00');
        const fim = DataHorario.somarMinutos(inicio, 60);
        const antigo = a.compromissoRepositorio.criar(criarRegistroCompromisso(a.usuario.id, inicio, fim));
        assert.throws(() => a.compromissoService.cancelar(a.usuario, antigo.id, 'Tarde demais'), ErroAplicacao);
        assert.equal(a.compromissoRepositorio.buscarCompromissoDoResponsavel(antigo.id, a.usuario.id).status, 'CONFIRMADO');
    } finally { a.banco.fechar(); }
});

async function verificarNotificacao(simularFalha, esperado) {
    const a = criarAmbiente();
    const anterior = configuracao.simularFalhaNotificacao;
    configuracao.simularFalhaNotificacao = simularFalha;
    try {
        const email = `${randomUUID()}@destinatario.local`;
        const criado = a.compromissoService.criar(a.usuario, dadosCompromisso(dataFutura(), '09:00', [email]));
        const registro = a.banco.conexao.prepare('SELECT * FROM notificacao WHERE destinatario = ?').get(email);
        assert.ok(registro);
        assert.equal(registro.compromisso_id, criado.id);
        assert.equal(registro.resultado, esperado);
        assert.ok(registro.data_criacao);
        assert.equal(registro.canal, 'EMAIL_SIMULADO');
    } finally {
        configuracao.simularFalhaNotificacao = anterior;
        a.banco.fechar();
    }
}

test('CT-15 — notificação simulada com sucesso registra data, destino e resultado', () => verificarNotificacao(false, 'SUCESSO_SIMULADO'));
test('CT-16 — falha simulada de notificação é registrada para rastreabilidade', () => verificarNotificacao(true, 'FALHA_SIMULADA'));

test('CT-17 — eventos implementados de cadastro, criação e cancelamento são vinculados ao usuário', () => {
    const a = criarAmbiente();
    try {
        const novo = a.autenticacaoService.cadastrar({ nome: 'Usuário Eventos', email: `${randomUUID()}@teste.local`, senha });
        const dono = a.usuarioRepositorio.buscarPorId(novo.usuario.id);
        const criado = a.compromissoService.criar(dono, dadosCompromisso());
        a.compromissoService.listar(dono, {});
        a.compromissoService.cancelar(dono, criado.id, 'Teste de evento');
        const tipos = a.banco.conexao.prepare('SELECT tipo FROM interacao WHERE usuario_id = ? ORDER BY data_criacao').all(dono.id).map(item => item.tipo);
        assert.ok(tipos.includes('CADASTRO'));
        assert.ok(tipos.includes('COMPROMISSO_CRIADO'));
        assert.ok(tipos.includes('COMPROMISSO_CANCELADO'));
        assert.equal(tipos.includes('CONSULTA_COMPROMISSOS'), false);
        assert.equal(tipos.includes('CONVITE_RESPONDIDO'), false);
    } finally { a.banco.fechar(); }
});

test('CT-18 — indicador administrativo consolida período pela API e pelo serviço', async () => {
    const a = criarAmbiente();
    let api;
    try {
        const admin = criarUsuario(a.usuarioRepositorio, 'Admin Teste', `${randomUUID()}@admin.local`, 'ADMIN');
        const data = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
        const inicio = DataHorario.inicioDoDia(data);
        const fim = DataHorario.fimDoDia(data);
        a.interacaoRepositorio.registrar(a.usuario.id, 'LOGIN', 'Sessão iniciada');
        a.interacaoRepositorio.registrar(a.usuario.id, 'COMPROMISSO_CRIADO', 'teste');
        a.compromissoService.criar(a.usuario, dadosCompromisso());
        const indicadores = a.indicadorService.consultar({ ...admin, perfil: 'ADMIN' }, inicio, fim);
        assert.equal(indicadores.usuariosAtivos, 2);
        assert.equal(indicadores.totalCompromissosCriados, 1);
        assert.equal(indicadores.totalInteracoes, 3);
        assert.equal(indicadores.interacoes.reduce((soma, item) => soma + item.total, 0), 3);
        assert.equal(indicadores.rankingUsuarios.find(item => item.id === a.usuario.id).total_compromissos, 1);
        api = await iniciarApi(a);
        const cookie = await autenticarApi(api.base, admin.email);
        const respostaApi = await requisitar(api.base, `/api/indicadores?inicio=${data}&fim=${data}`, { cookie });
        assert.equal(respostaApi.resposta.status, 200);
        assert.equal(respostaApi.dados.indicadores.totalCompromissosCriados, 1);
        assert.equal(respostaApi.dados.indicadores.totalInteracoes, 4);
    } finally { if (api) await api.fechar(); a.banco.fechar(); }
});
test('CT-19 — convite individual fica registrado como pendente e solicita notificação simulada', () => {
    const a = criarAmbiente();
    try {
        const email = `${randomUUID()}@destinatario.local`;
        const criado = a.compromissoService.criar(a.usuario, dadosCompromisso(dataFutura(), '09:00', [email]));
        assert.equal(criado.convites.length, 1);
        assert.equal(criado.convites[0].status, 'PENDENTE');
        assert.equal(a.banco.conexao.prepare('SELECT COUNT(*) AS total FROM notificacao WHERE destinatario = ?').get(email).total, 1);
    } finally { a.banco.fechar(); }
});

test('CT-20 — convites múltiplos geram um registro e uma solicitação por destinatário', () => {
    const a = criarAmbiente();
    try {
        const emails = [`${randomUUID()}@destinatario.local`, `${randomUUID()}@destinatario.local`];
        const criado = a.compromissoService.criar(a.usuario, dadosCompromisso(dataFutura(), '09:00', emails));
        assert.equal(criado.convites.length, 2);
        for (const email of emails) {
            assert.equal(a.banco.conexao.prepare('SELECT COUNT(*) AS total FROM convite WHERE lower(email_convidado) = lower(?)').get(email).total, 1);
            assert.equal(a.banco.conexao.prepare('SELECT COUNT(*) AS total FROM notificacao WHERE destinatario = ?').get(email).total, 1);
        }
    } finally { a.banco.fechar(); }
});

test('CT-21 — e-mail inválido é rejeitado e duplicatas no mesmo envio não criam convites repetidos', () => {
    const a = criarAmbiente();
    try {
        assert.throws(() => a.compromissoService.criar(a.usuario, dadosCompromisso(dataFutura(), '09:00', ['email inválido'])), ErroAplicacao);
        assert.equal(a.banco.conexao.prepare('SELECT COUNT(*) AS total FROM compromisso').get().total, 0);
        const email = `${randomUUID()}@destinatario.local`;
        const criado = a.compromissoService.criar(a.usuario, dadosCompromisso(dataFutura(), '09:00', [email, email.toUpperCase()]));
        assert.equal(criado.convites.length, 1);
        assert.equal(a.banco.conexao.prepare('SELECT COUNT(*) AS total FROM convite WHERE compromisso_id = ?').get(criado.id).total, 1);
        assert.throws(() => a.conviteRepositorio.criar({ compromissoId: criado.id, email, status: 'PENDENTE' }), /UNIQUE constraint failed/);
    } finally { a.banco.fechar(); }
});

