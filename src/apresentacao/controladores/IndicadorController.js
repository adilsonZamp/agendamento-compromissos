import { responderJSON } from '../utilitarios/RespostaHttp.js';
import { DataHorario } from '../../dominio/servicos/DataHorario.js';

export class IndicadorController {
    constructor(indicadorService) {
        this.indicadorService = indicadorService;
    }

    consultar(requisicao, resposta, dados, usuario, parametros, url) {
        const inicioData = url.searchParams.get('inicio');
        const fimData = url.searchParams.get('fim');
        const inicio = DataHorario.inicioDoDia(inicioData);
        const fim = DataHorario.fimDoDia(fimData);
        const indicadores = this.indicadorService.consultar(usuario, inicio, fim);
        responderJSON(resposta, 200, { indicadores });
    }
}
