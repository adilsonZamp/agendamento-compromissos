import { ErroAplicacao } from '../dominio/erros/ErroAplicacao.js';
import { responderJSON } from './utilitarios/RespostaHttp.js';

export class Roteador {
    constructor(controladores, autenticacaoMiddleware) {
        this.controladores = controladores;
        this.autenticacaoMiddleware = autenticacaoMiddleware;
        this.rotas = this.configurarRotas();
    }

    configurarRotas() {
        const { autenticacao, compromisso, categoria, convite, indicador } = this.controladores;

        return [
            { metodo: 'GET', caminho: /^\/api\/health$/, protegido: false, executar: () => ({ mensagem: 'API em funcionamento.' }) },
            { metodo: 'POST', caminho: /^\/api\/auth\/cadastro$/, protegido: false, executar: contexto => autenticacao.cadastrar(contexto.requisicao, contexto.resposta, contexto.dados) },
            { metodo: 'POST', caminho: /^\/api\/auth\/entrar$/, protegido: false, executar: contexto => autenticacao.entrar(contexto.requisicao, contexto.resposta, contexto.dados) },
            { metodo: 'POST', caminho: /^\/api\/auth\/sair$/, protegido: false, executar: contexto => autenticacao.sair(contexto.requisicao, contexto.resposta) },
            { metodo: 'GET', caminho: /^\/api\/auth\/atual$/, protegido: true, executar: contexto => autenticacao.atual(contexto.requisicao, contexto.resposta, contexto.usuario) },
            { metodo: 'GET', caminho: /^\/api\/compromissos$/, protegido: true, usuarioComum: true, executar: contexto => compromisso.listar(contexto.requisicao, contexto.resposta, contexto.usuario, contexto.parametros, contexto.url) },
            { metodo: 'POST', caminho: /^\/api\/compromissos$/, protegido: true, usuarioComum: true, executar: contexto => compromisso.criar(contexto.requisicao, contexto.resposta, contexto.dados, contexto.usuario) },
            { metodo: 'GET', caminho: /^\/api\/disponibilidade$/, protegido: true, usuarioComum: true, executar: contexto => compromisso.disponibilidade(contexto.requisicao, contexto.resposta, contexto.usuario, contexto.parametros, contexto.url) },
            { metodo: 'PATCH', caminho: /^\/api\/compromissos\/([^/]+)\/reagendar$/, protegido: true, usuarioComum: true, executar: contexto => compromisso.reagendar(contexto.requisicao, contexto.resposta, contexto.dados, contexto.usuario, contexto.parametros) },
            { metodo: 'PATCH', caminho: /^\/api\/compromissos\/([^/]+)\/cancelar$/, protegido: true, usuarioComum: true, executar: contexto => compromisso.cancelar(contexto.requisicao, contexto.resposta, contexto.dados, contexto.usuario, contexto.parametros) },
            { metodo: 'GET', caminho: /^\/api\/categorias$/, protegido: true, usuarioComum: true, executar: contexto => categoria.listar(contexto.requisicao, contexto.resposta, contexto.dados, contexto.usuario) },
            { metodo: 'POST', caminho: /^\/api\/categorias$/, protegido: true, usuarioComum: true, executar: contexto => categoria.criar(contexto.requisicao, contexto.resposta, contexto.dados, contexto.usuario) },
            { metodo: 'GET', caminho: /^\/api\/convites$/, protegido: true, usuarioComum: true, executar: contexto => convite.listar(contexto.requisicao, contexto.resposta, contexto.dados, contexto.usuario) },
            { metodo: 'PATCH', caminho: /^\/api\/convites\/([^/]+)\/responder$/, protegido: true, usuarioComum: true, executar: contexto => convite.responder(contexto.requisicao, contexto.resposta, contexto.dados, contexto.usuario, contexto.parametros) },
            { metodo: 'GET', caminho: /^\/api\/notificacoes$/, protegido: true, usuarioComum: true, executar: contexto => convite.notificacoes(contexto.requisicao, contexto.resposta, contexto.dados, contexto.usuario) },
            { metodo: 'GET', caminho: /^\/api\/indicadores$/, protegido: true, executar: contexto => indicador.consultar(contexto.requisicao, contexto.resposta, contexto.dados, contexto.usuario, contexto.parametros, contexto.url) }
        ];
    }

    async tratar(requisicao, resposta) {
        const url = new URL(requisicao.url, `http://${requisicao.headers.host || 'localhost'}`);
        const rota = this.rotas.find(item => item.metodo === requisicao.method && item.caminho.test(url.pathname));

        if (!rota) {
            responderJSON(resposta, 404, { erro: 'Rota não encontrada.' });
            return;
        }

        try {
            const usuario = rota.protegido
                ? this.autenticacaoMiddleware.obterUsuario(requisicao)
                : null;

            if (rota.protegido && !usuario) {
                throw new ErroAplicacao('Faça login para continuar.', 401, 'NAO_AUTENTICADO');
            }

            if (rota.usuarioComum && usuario.perfil === 'ADMIN') {
                throw new ErroAplicacao('Acesso permitido apenas ao painel de indicadores para administradores.', 403, 'ACESSO_NEGADO');
            }

            const dados = ['POST', 'PUT', 'PATCH'].includes(requisicao.method)
                ? await this.lerCorpo(requisicao)
                : {};

            const parametros = url.pathname.match(rota.caminho) || [];
            const resultado = await rota.executar({
                requisicao,
                resposta,
                dados,
                usuario,
                parametros,
                url
            });

            if (resultado !== undefined && !resposta.headersSent) {
                responderJSON(resposta, 200, resultado);
            }
        } catch (erro) {
            if (resposta.headersSent) return;
            if (erro instanceof ErroAplicacao) {
                responderJSON(resposta, erro.status, { erro: erro.message, codigo: erro.codigo });
                return;
            }

            if (erro.message?.includes('UNIQUE constraint failed')) {
                responderJSON(resposta, 409, { erro: 'Este registro já existe.', codigo: 'REGISTRO_DUPLICADO' });
                return;
            }

            console.error('Erro ao processar requisição:', erro);
            responderJSON(resposta, 500, { erro: 'Ocorreu um erro interno. Consulte o terminal do servidor.' });
        }
    }

    async lerCorpo(requisicao) {
        const partes = [];
        let tamanho = 0;

        for await (const parte of requisicao) {
            tamanho += parte.length;
            if (tamanho > 1_000_000) {
                throw new ErroAplicacao('O corpo da requisição excede o limite permitido.', 413, 'CORPO_MUITO_GRANDE');
            }
            partes.push(parte);
        }

        if (partes.length === 0) return {};
        try {
            return JSON.parse(Buffer.concat(partes).toString('utf8'));
        } catch {
            throw new ErroAplicacao('O corpo da requisição contém JSON inválido.');
        }
    }
}
