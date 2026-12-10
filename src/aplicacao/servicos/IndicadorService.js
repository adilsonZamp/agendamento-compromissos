import { ErroAplicacao } from '../../dominio/erros/ErroAplicacao.js';

export class IndicadorService {
    constructor(conexao, usuarioRepositorio, interacaoRepositorio) {
        this.conexao = conexao;
        this.usuarioRepositorio = usuarioRepositorio;
        this.interacaoRepositorio = interacaoRepositorio;
    }

    consultar(usuario, inicio, fim) {
        if (usuario.perfil !== 'ADMIN') {
            throw new ErroAplicacao('Apenas administradores podem consultar os indicadores.', 403, 'ACESSO_NEGADO');
        }
        if (!inicio || !fim || inicio > fim) {
            throw new ErroAplicacao('Informe um período válido para a consulta.');
        }

        // O controlador converte o último dia selecionado em um limite ISO exclusivo.
        const limiteFim = fim;

        const total = this.conexao.prepare(`
            SELECT COUNT(*) AS total FROM compromisso
            WHERE data_criacao >= ? AND data_criacao < ?
        `).get(inicio, limiteFim).total;

        const cancelados = this.conexao.prepare(`
            SELECT COUNT(*) AS total FROM compromisso
            WHERE status = 'CANCELADO' AND data_criacao >= ? AND data_criacao < ?
        `).get(inicio, limiteFim).total;

        const confirmados = this.conexao.prepare(`
            SELECT COUNT(*) AS total FROM compromisso
            WHERE status = 'CONFIRMADO' AND data_hora_inicio >= ? AND data_hora_inicio < ?
        `).get(inicio, limiteFim).total;

        const convites = this.conexao.prepare(`
            SELECT COUNT(*) AS total FROM convite
            WHERE data_envio >= ? AND data_envio < ?
        `).get(inicio, limiteFim).total;

        const usuariosAtivos = this.conexao.prepare(`SELECT COUNT(*) AS total FROM usuario WHERE ativo = 1`).get().total;
        const novosUsuarios = this.conexao.prepare(`
            SELECT COUNT(*) AS total FROM usuario WHERE data_cadastro >= ? AND data_cadastro < ?
        `).get(inicio, limiteFim).total;
        const totalInteracoes = this.conexao.prepare(`
            SELECT COUNT(*) AS total FROM interacao WHERE data_criacao >= ? AND data_criacao < ?
        `).get(inicio, limiteFim).total;
        const compromissosPorDia = this.conexao.prepare(`
            SELECT substr(data_criacao, 1, 10) AS data, COUNT(*) AS total
            FROM compromisso WHERE data_criacao >= ? AND data_criacao < ?
            GROUP BY substr(data_criacao, 1, 10) ORDER BY data
        `).all(inicio, limiteFim);

        return {
            totalUsuarios: this.usuarioRepositorio.contar(),
            usuariosAtivos,
            novosUsuarios,
            totalCompromissosCriados: total,
            totalConfirmados: confirmados,
            totalCancelados: cancelados,
            totalConvites: convites,
            totalInteracoes,
            taxaCancelamento: total ? Math.round((cancelados / total) * 100) : 0,
            compromissosPorDia,
            interacoes: this.interacaoRepositorio.resumirPorPeriodo(inicio, limiteFim),
            rankingUsuarios: this.interacaoRepositorio.ranquearUsuarios(inicio, limiteFim)
        };
    }
}
