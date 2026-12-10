import { ErroAplicacao } from '../erros/ErroAplicacao.js';

export class PoliticaCancelamento {
    podeCancelar(compromisso) {
        if (compromisso.papel === 'CONVIDADO') {
            throw new ErroAplicacao('Somente o responsável pode cancelar este compromisso.', 403, 'ACESSO_NEGADO');
        }

        if (compromisso.status !== 'CONFIRMADO') {
            throw new ErroAplicacao('Este compromisso já está cancelado.');
        }

        if (new Date(compromisso.data_hora_inicio) <= new Date()) {
            throw new ErroAplicacao('Não é permitido cancelar um compromisso que já começou ou passou.');
        }
    }
}
