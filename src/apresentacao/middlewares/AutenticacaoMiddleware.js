import { lerCookie } from '../utilitarios/RespostaHttp.js';

export class AutenticacaoMiddleware {
    constructor(sessaoRepositorio, usuarioRepositorio) {
        this.sessaoRepositorio = sessaoRepositorio;
        this.usuarioRepositorio = usuarioRepositorio;
    }

    obterUsuario(requisicao) {
        const token = lerCookie(requisicao.headers.cookie, 'sessao');
        const usuarioId = this.sessaoRepositorio.buscarUsuario(token);
        if (!usuarioId) return null;

        const usuario = this.usuarioRepositorio.buscarPorId(usuarioId);
        if (!usuario || !usuario.ativo) return null;

        return {
            id: usuario.id,
            nome: usuario.nome,
            email: usuario.email,
            perfil: usuario.perfil
        };
    }
}
