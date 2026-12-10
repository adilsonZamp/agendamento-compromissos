import { randomUUID } from 'node:crypto';

export class CompromissoRepositorio {
    constructor(conexao) {
        this.conexao = conexao;
    }

    criar(compromisso) {
        this.conexao.exec('BEGIN IMMEDIATE');
        try {
            if (this.temConflito(compromisso.usuarioId, compromisso.inicio, compromisso.fim)) {
                throw new Error('HORARIO_OCUPADO');
            }

            this.conexao.prepare(`
                INSERT INTO compromisso (
                    id, usuario_id, categoria_id, titulo, descricao,
                    data_hora_inicio, data_hora_fim, local, status,
                    data_criacao, data_atualizacao
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `).run(
                compromisso.id,
                compromisso.usuarioId,
                compromisso.categoriaId,
                compromisso.titulo,
                compromisso.descricao,
                compromisso.inicio,
                compromisso.fim,
                compromisso.local,
                compromisso.status,
                compromisso.dataCriacao,
                compromisso.dataAtualizacao
            );

            this.conexao.exec('COMMIT');
            return this.conexao.prepare('SELECT * FROM compromisso WHERE id = ?').get(compromisso.id);
        } catch (erro) {
            this.conexao.exec('ROLLBACK');
            throw erro;
        }
    }

    temConflito(usuarioId, inicio, fim, ignorarId = null) {
        const condicaoIgnorar = ignorarId ? 'AND c.id <> ?' : '';
        const parametros = [usuarioId, fim, inicio, usuarioId];
        if (ignorarId) parametros.push(ignorarId);

        return Boolean(this.conexao.prepare(`
            SELECT 1
            FROM compromisso c
            LEFT JOIN participacao p ON p.compromisso_id = c.id AND p.usuario_id = ? AND p.status = 'ACEITO'
            WHERE c.status = 'CONFIRMADO'
                AND c.data_hora_inicio < ?
                AND c.data_hora_fim > ?
                AND (c.usuario_id = ? OR p.usuario_id IS NOT NULL)
                ${condicaoIgnorar}
            LIMIT 1
        `).get(...parametros));
    }

    adicionarParticipacao(usuarioId, compromissoId, status = 'ACEITO') {
        this.conexao.prepare(`
            INSERT INTO participacao (id, usuario_id, compromisso_id, status, data_resposta)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(usuario_id, compromisso_id) DO UPDATE SET
                status = excluded.status, data_resposta = excluded.data_resposta
        `).run(randomUUID(), usuarioId, compromissoId, status, new Date().toISOString());
    }

    buscarCompromissoDoResponsavel(id, usuarioId) {
        return this.conexao.prepare(`
            SELECT * FROM compromisso WHERE id = ? AND usuario_id = ?
        `).get(id, usuarioId) || null;
    }

    reagendar(id, usuarioId, inicioNovo, fimNovo) {
        this.conexao.exec('BEGIN IMMEDIATE');
        try {
            const atual = this.buscarCompromissoDoResponsavel(id, usuarioId);
            if (!atual) throw new Error('COMPROMISSO_NAO_ENCONTRADO');
            if (atual.status !== 'CONFIRMADO') throw new Error('COMPROMISSO_CANCELADO');

            if (this.temConflito(usuarioId, inicioNovo, fimNovo, id)) {
                throw new Error('HORARIO_OCUPADO');
            }

            const participantes = this.conexao.prepare(`
                SELECT usuario_id FROM participacao WHERE compromisso_id = ? AND status = 'ACEITO'
            `).all(id);

            for (const participante of participantes) {
                if (this.temConflito(participante.usuario_id, inicioNovo, fimNovo, id)) {
                    throw new Error('HORARIO_PARTICIPANTE_OCUPADO');
                }
            }

            this.conexao.prepare(`
                INSERT INTO historico_compromisso (
                    id, compromisso_id, usuario_id, inicio_anterior,
                    fim_anterior, inicio_novo, fim_novo, data_alteracao
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `).run(
                randomUUID(), id, usuarioId, atual.data_hora_inicio,
                atual.data_hora_fim, inicioNovo, fimNovo, new Date().toISOString()
            );

            this.conexao.prepare(`
                UPDATE compromisso
                SET data_hora_inicio = ?, data_hora_fim = ?, data_atualizacao = ?
                WHERE id = ? AND usuario_id = ?
            `).run(inicioNovo, fimNovo, new Date().toISOString(), id, usuarioId);

            this.conexao.exec('COMMIT');
            return this.conexao.prepare('SELECT * FROM compromisso WHERE id = ?').get(id);
        } catch (erro) {
            this.conexao.exec('ROLLBACK');
            throw erro;
        }
    }

    cancelar(id, usuarioId, motivo) {
        this.conexao.exec('BEGIN IMMEDIATE');
        try {
            const atual = this.buscarCompromissoDoResponsavel(id, usuarioId);
            if (!atual) throw new Error('COMPROMISSO_NAO_ENCONTRADO');
            if (atual.status !== 'CONFIRMADO') throw new Error('COMPROMISSO_CANCELADO');

            const agora = new Date().toISOString();
            this.conexao.prepare(`
                UPDATE compromisso
                SET status = 'CANCELADO', data_cancelamento = ?,
                    motivo_cancelamento = ?, data_atualizacao = ?
                WHERE id = ? AND usuario_id = ?
            `).run(agora, motivo || null, agora, id, usuarioId);

            this.conexao.exec('COMMIT');
            return this.conexao.prepare('SELECT * FROM compromisso WHERE id = ?').get(id);
        } catch (erro) {
            this.conexao.exec('ROLLBACK');
            throw erro;
        }
    }
}
