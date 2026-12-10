export class OuvinteAgendamento {
    constructor(agendaRepositorio, fabricaNotificadores) {
        this.agendaRepositorio = agendaRepositorio;
        this.notificador = fabricaNotificadores.criar();
    }

    executar(evento) {
        const destinatarios = this.agendaRepositorio.listarDestinatarios(evento.compromissoId);
        const tipo = evento.tipo;

        for (const destinatario of destinatarios) {
            this.notificador.enviar({
                usuarioId: destinatario.usuario_id || null,
                compromissoId: evento.compromissoId,
                tipo,
                destinatario: destinatario.email
            });
        }
    }
}
