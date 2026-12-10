import { randomUUID } from 'node:crypto';

export class CategoriaRepositorio {
    constructor(conexao) {
        this.conexao = conexao;
    }

    criar(usuarioId, nome, cor = '#64748b', descricao = null) {
        const categoria = { id: randomUUID(), usuarioId, nome: nome.trim(), cor, descricao };
        this.conexao.prepare(`
            INSERT INTO categoria (id, usuario_id, nome, cor, descricao)
            VALUES (?, ?, ?, ?, ?)
        `).run(categoria.id, categoria.usuarioId, categoria.nome, categoria.cor, categoria.descricao);
        return categoria;
    }

    criarPadrao(usuarioId) {
        const padroes = [
            { nome: 'Pessoal', cor: '#0f766e' },
            { nome: 'Trabalho', cor: '#2563eb' },
            { nome: 'Estudos', cor: '#7c3aed' }
        ];

        for (const categoria of padroes) {
            this.criar(usuarioId, categoria.nome, categoria.cor);
        }
    }

    listarPorUsuario(usuarioId) {
        return this.conexao.prepare(`
            SELECT id, nome, cor, descricao
            FROM categoria WHERE usuario_id = ? ORDER BY nome
        `).all(usuarioId);
    }

    buscarDoUsuario(id, usuarioId) {
        return this.conexao.prepare(`
            SELECT id, nome, cor, descricao
            FROM categoria WHERE id = ? AND usuario_id = ?
        `).get(id, usuarioId) || null;
    }
}
