export class ErroAplicacao extends Error {
    constructor(mensagem, status = 400, codigo = 'ERRO_VALIDACAO') {
        super(mensagem);
        this.name = 'ErroAplicacao';
        this.status = status;
        this.codigo = codigo;
    }
}
