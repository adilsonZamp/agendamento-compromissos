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
            SELECT v.*, c.titulo AS compromisso_titulo,
                c.data_hora_inicio, c.status AS compromisso_status,
                u.nome AS responsavel_nome,
                CASE WHEN c.usuario_id = ? THEN 'ENVIADO' ELSE 'RECEBIDO' END AS papel
            FROM convite v
            JOIN compromisso c ON c.id = v.compromisso_id
            JOIN usuario u ON u.id = c.usuario_id
            WHERE c.usuario_id = ?
                OR lower(v.email_convidado) = lower((SELECT email FROM usuario WHERE id = ?))
            ORDER BY v.data_envio DESC
        `).all(usuarioId, usuarioId, usuarioId);
    }
}
