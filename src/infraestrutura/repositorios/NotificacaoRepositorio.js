import { randomUUID } from 'node:crypto';

export class NotificacaoRepositorio {
    constructor(conexao) {
        this.conexao = conexao;
    }

    registrar({ usuarioId, compromissoId, tipo, destinatario, canal, resultado, mensagem }) {
        const notificacao = {
            id: randomUUID(),
            usuarioId: usuarioId || null,
            compromissoId: compromissoId || null,
            tipo,
            destinatario,
            canal,
            resultado,
            mensagem: mensagem || null,
            dataCriacao: new Date().toISOString()
        };

        this.conexao.prepare(`
            INSERT INTO notificacao (
                id, usuario_id, compromisso_id, tipo, destinatario,
                canal, resultado, mensagem, data_criacao
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            notificacao.id, notificacao.usuarioId, notificacao.compromissoId,
            notificacao.tipo, notificacao.destinatario, notificacao.canal,
            notificacao.resultado, notificacao.mensagem, notificacao.dataCriacao
        );

        return notificacao;
    }

    listarPorUsuario(usuarioId) {
        return this.conexao.prepare(`
            SELECT id, compromisso_id, tipo, destinatario, canal,
                resultado, mensagem, data_criacao
            FROM notificacao WHERE usuario_id = ?
            ORDER BY data_criacao DESC LIMIT 50
        `).all(usuarioId);
    }
}
