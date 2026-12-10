export class Convite {
    constructor({ id, compromissoId, email, mensagem, status, dataEnvio }) {
        this.id = id;
        this.compromissoId = compromissoId;
        this.email = email;
        this.mensagem = mensagem || null;
        this.status = status;
        this.dataEnvio = dataEnvio;
    }
}
