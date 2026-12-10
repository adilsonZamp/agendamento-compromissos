import { configuracao } from '../../configuracao/Configuracao.js';

export class NotificadorSimulado {
    constructor(notificacaoRepositorio) {
        this.notificacaoRepositorio = notificacaoRepositorio;
    }

    enviar({ usuarioId, compromissoId, tipo, destinatario }) {
        const falhou = configuracao.simularFalhaNotificacao;
        return this.notificacaoRepositorio.registrar({
            usuarioId,
            compromissoId,
            tipo,
            destinatario,
            canal: 'EMAIL_SIMULADO',
            resultado: falhou ? 'FALHA_SIMULADA' : 'SUCESSO_SIMULADO',
            mensagem: falhou
                ? 'Falha simulada para testar o registro de notificações.'
                : 'Notificação registrada em modo de demonstração. Nenhum e-mail real foi enviado.'
        });
    }
}
