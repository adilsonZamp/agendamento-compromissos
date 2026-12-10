import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { BancoDados } from '../src/configuracao/BancoDados.js';
import { UsuarioRepositorio } from '../src/infraestrutura/repositorios/UsuarioRepositorio.js';
import { CompromissoRepositorio } from '../src/infraestrutura/repositorios/CompromissoRepositorio.js';
import { AgendaRepositorio } from '../src/infraestrutura/repositorios/AgendaRepositorio.js';
import { CriptografiaSenha } from '../src/aplicacao/servicos/CriptografiaSenha.js';
import { Compromisso } from '../src/dominio/entidades/Compromisso.js';
import { PoliticaCancelamento } from '../src/dominio/politicas/PoliticaCancelamento.js';
import { ErroAplicacao } from '../src/dominio/erros/ErroAplicacao.js';

function criarAmbiente() {
    const banco = new BancoDados(':memory:');
    const usuarios = new UsuarioRepositorio(banco.conexao);
    const compromissos = new CompromissoRepositorio(banco.conexao);
    const usuario = usuarios.criar({
        nome: 'Pessoa de Teste',
        email: `${randomUUID()}@teste.local`,
        senhaHash: 'hash-de-teste'
    });

    return { banco, usuario, compromissos };
}

function criarCompromisso(usuarioId, inicio, duracao = 60) {
    const fim = new Date(new Date(inicio).getTime() + duracao * 60_000).toISOString();
    const agora = new Date().toISOString();

    return {
        id: randomUUID(),
        usuarioId,
        categoriaId: null,
        titulo: 'Compromisso de teste',
        descricao: null,
        inicio,
        fim,
        local: null,
        status: 'CONFIRMADO',
        dataCriacao: agora,
        dataAtualizacao: agora
    };
}

test('senha é armazenada em hash e validada sem comparação direta', () => {
    const hash = CriptografiaSenha.gerarHash('SenhaSegura123');
    assert.notEqual(hash, 'SenhaSegura123');
    assert.equal(CriptografiaSenha.conferir('SenhaSegura123', hash), true);
    assert.equal(CriptografiaSenha.conferir('SenhaErrada123', hash), false);
});

test('entidade rejeita compromisso com duração inválida', () => {
    assert.throws(() => Compromisso.criar({
        titulo: 'Inválido',
        inicio: new Date(Date.now() + 60_000).toISOString(),
        fim: new Date(Date.now() - 60_000).toISOString()
    }), ErroAplicacao);
});

test('repositório impede sobreposição, mas permite horários adjacentes', () => {
    const ambiente = criarAmbiente();
    try {
        const inicio = new Date(Date.now() + 24 * 60 * 60_000).toISOString();
        const primeiro = criarCompromisso(ambiente.usuario.id, inicio, 60);
        ambiente.compromissos.criar(primeiro);

        const sobreposto = criarCompromisso(
            ambiente.usuario.id,
            new Date(new Date(inicio).getTime() + 30 * 60_000).toISOString(),
            60
        );
        assert.throws(() => ambiente.compromissos.criar(sobreposto), /HORARIO_OCUPADO/);

        const adjacente = criarCompromisso(
            ambiente.usuario.id,
            new Date(new Date(inicio).getTime() + 60 * 60_000).toISOString(),
            60
        );
        assert.doesNotThrow(() => ambiente.compromissos.criar(adjacente));
    } finally {
        ambiente.banco.fechar();
    }
});

test('reagendamento preserva histórico e não altera o horário antigo em caso de conflito', () => {
    const ambiente = criarAmbiente();
    try {
        const inicio = new Date(Date.now() + 24 * 60 * 60_000).toISOString();
        const primeiro = criarCompromisso(ambiente.usuario.id, inicio, 60);
        const segundo = criarCompromisso(
            ambiente.usuario.id,
            new Date(new Date(inicio).getTime() + 2 * 60 * 60_000).toISOString(),
            60
        );
        ambiente.compromissos.criar(primeiro);
        ambiente.compromissos.criar(segundo);

        const conflito = new Date(new Date(inicio).getTime() + 2 * 60 * 60_000).toISOString();
        assert.throws(() => ambiente.compromissos.reagendar(primeiro.id, ambiente.usuario.id, conflito,
            new Date(new Date(conflito).getTime() + 60 * 60_000).toISOString()), /HORARIO_OCUPADO/);

        const compromissoOriginal = ambiente.compromissos.buscarCompromissoDoResponsavel(primeiro.id, ambiente.usuario.id);
        assert.equal(compromissoOriginal.data_hora_inicio, inicio);

        const novoInicio = new Date(new Date(inicio).getTime() + 4 * 60 * 60_000).toISOString();
        ambiente.compromissos.reagendar(primeiro.id, ambiente.usuario.id, novoInicio,
            new Date(new Date(novoInicio).getTime() + 60 * 60_000).toISOString());

        const historico = ambiente.banco.conexao.prepare(
            'SELECT COUNT(*) AS total FROM historico_compromisso WHERE compromisso_id = ?'
        ).get(primeiro.id);
        assert.equal(historico.total, 1);
    } finally {
        ambiente.banco.fechar();
    }
});

test('política bloqueia cancelamento por convidado', () => {
    const politica = new PoliticaCancelamento();
    assert.throws(() => politica.podeCancelar({
        papel: 'CONVIDADO',
        status: 'CONFIRMADO',
        data_hora_inicio: new Date(Date.now() + 60 * 60_000).toISOString()
    }), erro => erro instanceof ErroAplicacao && erro.status === 403);
});

test('convite reserva a agenda de participante cadastrado quando há disponibilidade', async () => {
    const ambiente = criarAmbiente();
    try {
        const convidado = new UsuarioRepositorio(ambiente.banco.conexao).criar({
            nome: 'Pessoa Convidada',
            email: `${randomUUID()}@teste.local`,
            senhaHash: 'hash-de-teste'
        });
        const { ConviteRepositorio } = await import('../src/infraestrutura/repositorios/ConviteRepositorio.js');
        const { ConviteService } = await import('../src/aplicacao/servicos/ConviteService.js');
        const conviteRepositorio = new ConviteRepositorio(ambiente.banco.conexao);
        const agendaRepositorio = new AgendaRepositorio(ambiente.banco.conexao);
        const servicoConvites = new ConviteService(
            new UsuarioRepositorio(ambiente.banco.conexao),
            ambiente.compromissos,
            conviteRepositorio
        );
        const inicio = new Date(Date.now() + 24 * 60 * 60_000).toISOString();
        const compromisso = criarCompromisso(ambiente.usuario.id, inicio, 60);
        ambiente.compromissos.criar(compromisso);

        const convites = servicoConvites.convidar(
            agendaRepositorio.buscarPorId(compromisso.id, ambiente.usuario.id),
            [convidado.email],
            'Convite de teste'
        );

        assert.equal(convites[0].status, 'RESERVADO_NA_AGENDA');
        assert.equal(ambiente.compromissos.temConflito(
            convidado.id,
            inicio,
            new Date(new Date(inicio).getTime() + 30 * 60_000).toISOString()
        ), true);
    } finally {
        ambiente.banco.fechar();
    }
});

test('reagendamento respeita os horários já ocupados pelos convidados', () => {
    const ambiente = criarAmbiente();
    try {
        const convidado = new UsuarioRepositorio(ambiente.banco.conexao).criar({
            nome: 'Convidado de Teste',
            email: `${randomUUID()}@teste.local`,
            senhaHash: 'hash-de-teste'
        });
        const inicioOriginal = new Date(Date.now() + 24 * 60 * 60_000).toISOString();
        const compromissoCompartilhado = criarCompromisso(ambiente.usuario.id, inicioOriginal, 60);
        ambiente.compromissos.criar(compromissoCompartilhado);
        ambiente.compromissos.adicionarParticipacao(convidado.id, compromissoCompartilhado.id);

        const inicioOcupado = new Date(new Date(inicioOriginal).getTime() + 3 * 60 * 60_000).toISOString();
        ambiente.compromissos.criar(criarCompromisso(convidado.id, inicioOcupado, 60));

        const fimNovo = new Date(new Date(inicioOcupado).getTime() + 60 * 60_000).toISOString();
        assert.throws(() => ambiente.compromissos.reagendar(
            compromissoCompartilhado.id,
            ambiente.usuario.id,
            inicioOcupado,
            fimNovo
        ), /HORARIO_PARTICIPANTE_OCUPADO/);

        const compromissoAtual = ambiente.compromissos.buscarCompromissoDoResponsavel(
            compromissoCompartilhado.id,
            ambiente.usuario.id
        );
        assert.equal(compromissoAtual.data_hora_inicio, inicioOriginal);
    } finally {
        ambiente.banco.fechar();
    }
});
