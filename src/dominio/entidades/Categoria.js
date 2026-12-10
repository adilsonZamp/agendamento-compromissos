import { ErroAplicacao } from '../erros/ErroAplicacao.js';

export class Categoria {
    constructor({ id, usuarioId, nome, cor = '#64748b', descricao = null }) {
        this.id = id;
        this.usuarioId = usuarioId;
        this.nome = nome;
        this.cor = cor;
        this.descricao = descricao;
    }

    static validarNome(nome) {
        if (!nome || nome.trim().length < 2 || nome.trim().length > 40) {
            throw new ErroAplicacao('O nome da categoria deve ter entre 2 e 40 caracteres.');
        }
    }
}
