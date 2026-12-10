import { ErroAplicacao } from '../erros/ErroAplicacao.js';

export class Usuario {
    constructor({ id, nome, email, senhaHash, perfil = 'USUARIO', ativo = true, dataCadastro }) {
        this.id = id;
        this.nome = nome;
        this.email = email;
        this.senhaHash = senhaHash;
        this.perfil = perfil;
        this.ativo = Boolean(ativo);
        this.dataCadastro = dataCadastro;
    }

    static carregar(registro) {
        return new Usuario({
            id: registro.id,
            nome: registro.nome,
            email: registro.email,
            senhaHash: registro.senha_hash,
            perfil: registro.perfil,
            ativo: registro.ativo,
            dataCadastro: registro.data_cadastro
        });
    }

    static validarCadastro({ nome, email, senha }) {
        if (!nome || nome.trim().length < 2) {
            throw new ErroAplicacao('Informe um nome com pelo menos 2 caracteres.');
        }

        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw new ErroAplicacao('Informe um e-mail válido.');
        }

        if (!senha || senha.length < 8) {
            throw new ErroAplicacao('A senha deve possuir pelo menos 8 caracteres.');
        }
    }
}
