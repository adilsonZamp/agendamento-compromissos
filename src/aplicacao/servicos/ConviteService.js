import { ErroAplicacao } from '../../dominio/erros/ErroAplicacao.js';

export class ConviteService {
    constructor(usuarioRepositorio, compromissoRepositorio, conviteRepositorio) {
        this.usuarioRepositorio = usuarioRepositorio;
        this.compromissoRepositorio = compromissoRepositorio;
        this.conviteRepositorio = conviteRepositorio;
    }

    validarEmails(emails) {
        if (!emails || !Array.isArray(emails)) return;
        for (const emailInformado of emails) {
            const email = String(emailInformado).trim();
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                throw new ErroAplicacao(`O e-mail \"${email}\" não é válido.`);
            }
        }
    }

    convidar(compromisso, emails, mensagem) {
        if (!emails || !Array.isArray(emails)) return [];

        const emailsUnicos = new Set();
        const convites = [];
        const responsavelId = compromisso.usuario_id || compromisso.usuarioId;
        const inicio = compromisso.data_hora_inicio || compromisso.inicio;
        const fim = compromisso.data_hora_fim || compromisso.fim;

        for (const emailInformado of emails) {
            const email = String(emailInformado).trim().toLowerCase();
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                throw new ErroAplicacao(`O e-mail "${email}" não é válido.`);
            }
            if (emailsUnicos.has(email)) continue;
            emailsUnicos.add(email);

            const convidado = this.usuarioRepositorio.buscarPorEmail(email);
            let status = 'PENDENTE_ENVIO_SIMULADO';

            if (convidado && convidado.id !== responsavelId) {
                const conflito = this.compromissoRepositorio.temConflito(
                    convidado.id,
                    inicio,
                    fim
                );

                if (conflito) {
                    status = 'CONFLITO_AGENDA';
                } else {
                    this.compromissoRepositorio.adicionarParticipacao(convidado.id, compromisso.id);
                    status = 'RESERVADO_NA_AGENDA';
                }
            } else if (convidado && convidado.id === responsavelId) {
                continue;
            }

            convites.push(this.conviteRepositorio.criar({
                compromissoId: compromisso.id,
                email,
                mensagem,
                status
            }));
        }

        return convites;
    }
}
