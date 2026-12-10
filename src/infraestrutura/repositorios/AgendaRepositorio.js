export class AgendaRepositorio {
    constructor(conexao) {
        this.conexao = conexao;
    }

    buscarPorId(id, usuarioId = null) {
        return this.conexao.prepare(`
            SELECT c.*, cat.nome AS categoria_nome,
                u.nome AS responsavel_nome,
                CASE WHEN c.usuario_id = ? THEN 'RESPONSAVEL' ELSE 'CONVIDADO' END AS papel
            FROM compromisso c
            LEFT JOIN categoria cat ON cat.id = c.categoria_id
            JOIN usuario u ON u.id = c.usuario_id
            LEFT JOIN participacao p ON p.compromisso_id = c.id AND p.usuario_id = ? AND p.status = 'ACEITO'
            WHERE c.id = ?
                AND (? IS NULL OR c.usuario_id = ? OR p.usuario_id IS NOT NULL)
            LIMIT 1
        `).get(usuarioId, usuarioId, id, usuarioId, usuarioId) || null;
    }

    listarPorUsuario(usuarioId, filtros = {}) {
        const condicoes = ['(c.usuario_id = ? OR p.usuario_id = ?)'];
        const parametros = [usuarioId, usuarioId];

        if (filtros.inicio) {
            condicoes.push('c.data_hora_inicio >= ?');
            parametros.push(filtros.inicio);
        }
        if (filtros.fim) {
            condicoes.push('c.data_hora_inicio < ?');
            parametros.push(filtros.fim);
        }
        if (filtros.status) {
            condicoes.push('c.status = ?');
            parametros.push(filtros.status);
        }

        return this.conexao.prepare(`
            SELECT DISTINCT c.*, cat.nome AS categoria_nome, cat.cor AS categoria_cor,
                u.nome AS responsavel_nome,
                CASE WHEN c.usuario_id = ? THEN 'RESPONSAVEL' ELSE 'CONVIDADO' END AS papel
            FROM compromisso c
            LEFT JOIN categoria cat ON cat.id = c.categoria_id
            JOIN usuario u ON u.id = c.usuario_id
            LEFT JOIN participacao p ON p.compromisso_id = c.id AND p.usuario_id = ? AND p.status = 'ACEITO'
            WHERE ${condicoes.join(' AND ')}
            ORDER BY c.data_hora_inicio
        `).all(usuarioId, usuarioId, ...parametros);
    }

    listarOcupados(usuarioId, inicioDia, fimDia, ignorarId = null) {
        const condicaoIgnorar = ignorarId ? 'AND c.id <> ?' : '';
        const parametros = [usuarioId, fimDia, inicioDia, usuarioId];
        if (ignorarId) parametros.push(ignorarId);

        return this.conexao.prepare(`
            SELECT DISTINCT c.id AS compromisso_id, c.data_hora_inicio, c.data_hora_fim
            FROM compromisso c
            LEFT JOIN participacao p ON p.compromisso_id = c.id AND p.usuario_id = ? AND p.status = 'ACEITO'
            WHERE c.status = 'CONFIRMADO'
                AND c.data_hora_inicio < ?
                AND c.data_hora_fim > ?
                AND (c.usuario_id = ? OR p.usuario_id IS NOT NULL)
                ${condicaoIgnorar}
            ORDER BY c.data_hora_inicio
        `).all(...parametros);
    }

    listarDestinatarios(id) {
        const destinatarios = this.conexao.prepare(`
            SELECT u.id AS usuario_id, u.email
            FROM compromisso c JOIN usuario u ON u.id = c.usuario_id
            WHERE c.id = ?
            UNION
            SELECT u.id AS usuario_id, v.email_convidado AS email
            FROM convite v
            LEFT JOIN usuario u ON lower(u.email) = lower(v.email_convidado)
            WHERE v.compromisso_id = ?
        `).all(id, id);

        const unicos = new Map();
        for (const destinatario of destinatarios) {
            if (!unicos.has(destinatario.email.toLowerCase())) {
                unicos.set(destinatario.email.toLowerCase(), destinatario);
            }
        }
        return [...unicos.values()];
    }
}
