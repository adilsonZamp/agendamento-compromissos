import { Usuario } from '../../dominio/entidades/Usuario.js';
import { ErroAplicacao } from '../../dominio/erros/ErroAplicacao.js';
import { CriptografiaSenha } from './CriptografiaSenha.js';

export class AutenticacaoService {
    constructor(usuarioRepositorio, sessaoRepositorio, categoriaRepositorio, interacaoRepositorio) {
        this.usuarioRepositorio = usuarioRepositorio;
        this.sessaoRepositorio = sessaoRepositorio;
        this.categoriaRepositorio = categoriaRepositorio;
        this.interacaoRepositorio = interacaoRepositorio;
    }

    cadastrar(dados) {
        Usuario.validarCadastro(dados);
        const email = dados.email.trim().toLowerCase();

        if (this.usuarioRepositorio.buscarPorEmail(email)) {
            throw new ErroAplicacao('Este e-mail já está cadastrado.', 409, 'EMAIL_EM_USO');
        }

        let usuario;
        try {
            usuario = this.usuarioRepositorio.criar({
                nome: dados.nome,
                email,
                senhaHash: CriptografiaSenha.gerarHash(dados.senha)
            });
        } catch (erro) {
            if (erro.message.includes('UNIQUE')) {
                throw new ErroAplicacao('Este e-mail já está cadastrado.', 409, 'EMAIL_EM_USO');
            }
            throw erro;
        }

        this.categoriaRepositorio.criarPadrao(usuario.id);
        this.interacaoRepositorio.registrar(usuario.id, 'CADASTRO', 'Conta criada');
        return this.iniciarSessao(usuario);
    }

    entrar(email, senha) {
        const usuario = this.usuarioRepositorio.buscarPorEmail(email || '');
        const senhaValida = usuario && CriptografiaSenha.conferir(senha || '', usuario.senhaHash);

        if (!usuario || !usuario.ativo || !senhaValida) {
            throw new ErroAplicacao('E-mail ou senha inválidos.', 401, 'CREDENCIAIS_INVALIDAS');
        }

        this.interacaoRepositorio.registrar(usuario.id, 'LOGIN', 'Sessão iniciada');
        return this.iniciarSessao(usuario);
    }

    iniciarSessao(usuario) {
        const token = this.sessaoRepositorio.criar(usuario.id);
        return { token, usuario: this.dadosPublicos(usuario) };
    }

    sair(token) {
        this.sessaoRepositorio.excluir(token);
    }

    dadosPublicos(usuario) {
        return {
            id: usuario.id,
            nome: usuario.nome,
            email: usuario.email,
            perfil: usuario.perfil
        };
    }
}
