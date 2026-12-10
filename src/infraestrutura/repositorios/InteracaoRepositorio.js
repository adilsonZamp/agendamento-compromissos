import { randomUUID } from 'node:crypto';

export class InteracaoRepositorio {
    constructor(conexao) {
        this.conexao = conexao;
    }

    registrar(usuarioId, tipo, detalhes = null) {
        this.conexao.prepare(`
            INSERT INTO interacao (id, usuario_id, tipo, detalhes, data_criacao)
            VALUES (?, ?, ?, ?, ?)
        `).run(randomUUID(), usuarioId || null, tipo, detalhes, new Date().toISOString());
    }

    resumirPorPeriodo(inicio, fim) {
        return this.conexao.prepare(`
            SELECT tipo, COUNT(*) AS total
            FROM interacao
            WHERE data_criacao >= ? AND data_criacao < ?
            GROUP BY tipo ORDER BY total DESC
        `).all(inicio, fim);
    }

    ranquearUsuarios(inicio, fim) {
        return this.conexao.prepare(`
            WITH uso_interacoes AS (
                SELECT usuario_id, COUNT(*) AS total_interacoes, MAX(data_criacao) AS ultima_atividade
                FROM interacao
                WHERE data_criacao >= ? AND data_criacao < ?
                GROUP BY usuario_id
            ), uso_compromissos AS (
                SELECT usuario_id, COUNT(*) AS total_compromissos
                FROM compromisso
                WHERE data_criacao >= ? AND data_criacao < ?
                GROUP BY usuario_id
            ), uso_convites AS (
                SELECT c.usuario_id, COUNT(v.id) AS total_convites
                FROM convite v
                JOIN compromisso c ON c.id = v.compromisso_id
                WHERE v.data_envio >= ? AND v.data_envio < ?
                GROUP BY c.usuario_id
            )
            SELECT u.id, u.nome, u.email, u.data_cadastro,
                COALESCE(i.total_interacoes, 0) AS total_interacoes,
                COALESCE(c.total_compromissos, 0) AS total_compromissos,
                COALESCE(v.total_convites, 0) AS total_convites,
                i.ultima_atividade
            FROM usuario u
            LEFT JOIN uso_interacoes i ON i.usuario_id = u.id
            LEFT JOIN uso_compromissos c ON c.usuario_id = u.id
            LEFT JOIN uso_convites v ON v.usuario_id = u.id
            WHERE u.perfil = 'USUARIO'
            ORDER BY total_interacoes DESC, total_compromissos DESC, u.data_cadastro ASC
        `).all(inicio, fim, inicio, fim, inicio, fim);
    }
}
