import { Usuario } from '../../dominio/entidades/Usuario.js';
import { randomUUID } from 'node:crypto';

export class UsuarioRepositorio {
    constructor(conexao) {
        this.conexao = conexao;
    }

    criar({ nome, email, senhaHash, perfil = 'USUARIO' }) {
        const usuario = {
            id: randomUUID(),
            nome: nome.trim(),
            email: email.trim().toLowerCase(),
            senhaHash,
            perfil,
            dataCadastro: new Date().toISOString()
        };

        this.conexao.prepare(`
            INSERT INTO usuario (id, nome, email, senha_hash, perfil, data_cadastro)
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(usuario.id, usuario.nome, usuario.email, usuario.senhaHash, usuario.perfil, usuario.dataCadastro);

        return this.buscarPorId(usuario.id);
    }

    buscarPorId(id) {
        const registro = this.conexao.prepare(`
            SELECT id, nome, email, senha_hash, perfil, ativo, data_cadastro
            FROM usuario WHERE id = ?
        `).get(id);
        return registro ? Usuario.carregar(registro) : null;
    }

    buscarPorEmail(email) {
        const registro = this.conexao.prepare(`
            SELECT id, nome, email, senha_hash, perfil, ativo, data_cadastro
            FROM usuario WHERE email = ? COLLATE NOCASE
        `).get(email.trim().toLowerCase());
        return registro ? Usuario.carregar(registro) : null;
    }

    contar() {
        return this.conexao.prepare('SELECT COUNT(*) AS total FROM usuario').get().total;
    }
}
