import { responderJSON } from '../utilitarios/RespostaHttp.js';

export class CompromissoController {
    constructor(compromissoService, disponibilidadeService) {
        this.compromissoService = compromissoService;
        this.disponibilidadeService = disponibilidadeService;
    }

    listar(requisicao, resposta, usuario, parametros, url) {
        const filtros = {
            inicio: url.searchParams.get('inicio') || null,
            fim: url.searchParams.get('fim') || null,
            status: url.searchParams.get('status') || null
        };
        const compromissos = this.compromissoService.listar(usuario, filtros);
        responderJSON(resposta, 200, { compromissos });
    }

    criar(requisicao, resposta, dados, usuario) {
        const compromisso = this.compromissoService.criar(usuario, dados);
        responderJSON(resposta, 201, { compromisso });
    }

    reagendar(requisicao, resposta, dados, usuario, parametros) {
        const compromisso = this.compromissoService.reagendar(usuario, parametros[1], dados);
        responderJSON(resposta, 200, { compromisso });
    }

    cancelar(requisicao, resposta, dados, usuario, parametros) {
        const compromisso = this.compromissoService.cancelar(usuario, parametros[1], dados.motivo);
        responderJSON(resposta, 200, { compromisso });
    }

    disponibilidade(requisicao, resposta, usuario, parametros, url) {
        const horarios = this.disponibilidadeService.consultar(
            usuario.id,
            url.searchParams.get('data'),
            url.searchParams.get('duracao') || 60,
            url.searchParams.get('ignorarId') || null
        );
        responderJSON(resposta, 200, { horarios });
    }
}
