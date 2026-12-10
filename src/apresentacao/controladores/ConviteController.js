import { responderJSON } from '../utilitarios/RespostaHttp.js';

export class ConviteController {
    constructor(conviteRepositorio, notificacaoRepositorio) {
        this.conviteRepositorio = conviteRepositorio;
        this.notificacaoRepositorio = notificacaoRepositorio;
    }

    listar(requisicao, resposta, dados, usuario) {
        responderJSON(resposta, 200, {
            convites: this.conviteRepositorio.listarPorUsuario(usuario.id)
        });
    }

    notificacoes(requisicao, resposta, dados, usuario) {
        responderJSON(resposta, 200, {
            notificacoes: this.notificacaoRepositorio.listarPorUsuario(usuario.id)
        });
    }
}
