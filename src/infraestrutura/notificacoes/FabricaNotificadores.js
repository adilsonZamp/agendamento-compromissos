import { NotificadorSimulado } from './NotificadorSimulado.js';

export class FabricaNotificadores {
    constructor(notificacaoRepositorio) {
        this.notificacaoRepositorio = notificacaoRepositorio;
    }

    criar() {
        return new NotificadorSimulado(this.notificacaoRepositorio);
    }
}
