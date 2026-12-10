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
        if (!inicio || !fim || inicio >= fim) {
            throw new ErroAplicacao('Informe um período válido para a consulta.');
        }

        const total = this.conexao.prepare(`
            SELECT COUNT(*) AS total FROM compromisso
            WHERE data_criacao >= ? AND data_criacao < ?
        `).get(inicio, fim).total;

        const cancelados = this.conexao.prepare(`
            SELECT COUNT(*) AS total FROM compromisso
            WHERE data_cancelamento >= ? AND data_cancelamento < ?
        `).get(inicio, fim).total;

        const confirmados = this.conexao.prepare(`
            SELECT COUNT(*) AS total FROM compromisso
            WHERE status = 'CONFIRMADO' AND data_hora_inicio >= ? AND data_hora_inicio < ?
        `).get(inicio, fim).total;

        const convites = this.conexao.prepare(`
            SELECT COUNT(*) AS total FROM convite
            WHERE data_envio >= ? AND data_envio < ?
        `).get(inicio, fim).total;

        return {
            totalUsuarios: this.usuarioRepositorio.contar(),
            totalCompromissosCriados: total,
            totalConfirmados: confirmados,
            totalCancelados: cancelados,
            totalConvites: convites,
            interacoes: this.interacaoRepositorio.resumirPorPeriodo(inicio, fim)
        };
    }
}
