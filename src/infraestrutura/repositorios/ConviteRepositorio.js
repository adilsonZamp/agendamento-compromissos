import { Convite } from '../../dominio/entidades/Convite.js';
import { randomUUID } from 'node:crypto';

export class ConviteRepositorio {
    constructor(conexao) {
        this.conexao = conexao;
    }

    criar({ compromissoId, email, mensagem, status }) {
        const convite = {
            id: randomUUID(),
            compromissoId,
            email: email.toLowerCase(),
            mensagem: mensagem || null,
            status,
            dataEnvio: new Date().toISOString()
        };

        this.conexao.prepare(`
            INSERT INTO convite (id, compromisso_id, email_convidado, mensagem, status, data_envio)
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(
            convite.id, convite.compromissoId, convite.email,
            convite.mensagem, convite.status, convite.dataEnvio
        );

        return new Convite(convite);
    }

    listarPorUsuario(usuarioId) {
        return this.conexao.prepare(`
            SELECT v.*, c.id AS compromisso_id, c.titulo AS compromisso_titulo,
                c.data_hora_inicio, c.status AS compromisso_status,
                u.nome AS responsavel_nome,
                convidado.nome AS convidado_nome,
                CASE WHEN c.usuario_id = ? THEN 'ENVIADO' ELSE 'RECEBIDO' END AS papel
            FROM convite v
            JOIN compromisso c ON c.id = v.compromisso_id
            JOIN usuario u ON u.id = c.usuario_id
            LEFT JOIN usuario convidado ON lower(convidado.email) = lower(v.email_convidado)
            WHERE c.usuario_id = ?
                OR lower(v.email_convidado) = lower((SELECT email FROM usuario WHERE id = ?))
            ORDER BY v.data_envio DESC
        `).all(usuarioId, usuarioId, usuarioId);
    }

    buscarParaResposta(id, email) {
        return this.conexao.prepare(`
            SELECT v.*, c.usuario_id AS responsavel_id, c.data_hora_inicio,
                c.data_hora_fim, c.status AS compromisso_status
            FROM convite v
            JOIN compromisso c ON c.id = v.compromisso_id
            WHERE v.id = ? AND lower(v.email_convidado) = lower(?)
        `).get(id, email) || null;
    }

    salvarResposta(id, status, motivo) {
        return this.conexao.prepare(`
            UPDATE convite SET status = ?, data_resposta = ?, motivo_recusa = ?
            WHERE id = ? AND status IN ('PENDENTE', 'PENDENTE_ENVIO_SIMULADO')
        `).run(status, new Date().toISOString(), motivo || null, id).changes > 0;
    }
}
