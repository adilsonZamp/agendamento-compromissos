import { responderJSON } from '../utilitarios/RespostaHttp.js';

export class ConviteController {
    constructor(conviteRepositorio, notificacaoRepositorio, conviteService) {
        this.notificacaoRepositorio = notificacaoRepositorio;
        this.conviteRepositorio = conviteRepositorio;
        this.conviteService = conviteService;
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

    responder(requisicao, resposta, dados, usuario, parametros) {
        const resultado = this.conviteService.responder(usuario, parametros[1], dados.acao, dados.motivo);
        responderJSON(resposta, 200, { convite: resultado });
    }
}
