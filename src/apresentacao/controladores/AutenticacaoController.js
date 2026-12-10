import { lerCookie, responderJSON } from '../utilitarios/RespostaHttp.js';

export class AutenticacaoController {
    constructor(autenticacaoService, sessaoRepositorio) {
        this.autenticacaoService = autenticacaoService;
        this.sessaoRepositorio = sessaoRepositorio;
    }

    cadastrar(requisicao, resposta, dados) {
        const resultado = this.autenticacaoService.cadastrar(dados);
        this.responderSessao(resposta, resultado, 201);
    }

    entrar(requisicao, resposta, dados) {
        const resultado = this.autenticacaoService.entrar(dados.email, dados.senha);
        this.responderSessao(resposta, resultado, 200);
    }

    sair(requisicao, resposta) {
        const token = lerCookie(requisicao.headers.cookie, 'sessao');
        this.autenticacaoService.sair(token);
        responderJSON(resposta, 200, { mensagem: 'Sessão encerrada.' }, {
            'Set-Cookie': 'sessao=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0'
        });
    }

    atual(requisicao, resposta, usuario) {
        responderJSON(resposta, 200, { usuario });
    }

    responderSessao(resposta, resultado, status) {
        const seguro = process.env.NODE_ENV === 'production' ? '; Secure' : '';
        responderJSON(resposta, status, { usuario: resultado.usuario }, {
            'Set-Cookie': `sessao=${encodeURIComponent(resultado.token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800${seguro}`
        });
    }
}
