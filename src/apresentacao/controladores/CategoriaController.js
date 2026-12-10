import { responderJSON } from '../utilitarios/RespostaHttp.js';

export class CategoriaController {
    constructor(categoriaService) {
        this.categoriaService = categoriaService;
    }

    listar(requisicao, resposta, dados, usuario) {
        responderJSON(resposta, 200, { categorias: this.categoriaService.listar(usuario) });
    }

    criar(requisicao, resposta, dados, usuario) {
        const categoria = this.categoriaService.criar(usuario, dados);
        responderJSON(resposta, 201, { categoria });
    }
}
