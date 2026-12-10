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
}
