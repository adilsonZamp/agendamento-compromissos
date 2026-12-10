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

        for (const emailInformado of emails) {
            const email = String(emailInformado).trim().toLowerCase();
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                throw new ErroAplicacao(`O e-mail "${email}" não é válido.`);
            }
            if (emailsUnicos.has(email)) continue;
            emailsUnicos.add(email);

            const convidado = this.usuarioRepositorio.buscarPorEmail(email);
            if (convidado && convidado.id === responsavelId) {
                continue;
            }

            convites.push(this.conviteRepositorio.criar({
                compromissoId: compromisso.id,
                email,
                mensagem,
                status: 'PENDENTE'
            }));
        }

        return convites;
    }

    responder(usuario, conviteId, acao, motivo) {
        if (!['ACEITAR', 'RECUSAR'].includes(acao)) {
            throw new ErroAplicacao('Escolha aceitar ou recusar o convite.');
        }
        const motivoRecusa = String(motivo || '').trim();
        if (acao === 'RECUSAR' && !motivoRecusa) {
            throw new ErroAplicacao('Informe o motivo da recusa.', 400, 'MOTIVO_OBRIGATORIO');
        }
        if (motivoRecusa.length > 500) {
            throw new ErroAplicacao('O motivo deve ter no máximo 500 caracteres.');
        }

        const conexao = this.compromissoRepositorio.conexao;
        conexao.exec('BEGIN IMMEDIATE');
        try {
            const convite = this.conviteRepositorio.buscarParaResposta(conviteId, usuario.email);
            if (!convite) throw new ErroAplicacao('Convite não encontrado.', 404, 'NAO_ENCONTRADO');
            if (!['PENDENTE', 'PENDENTE_ENVIO_SIMULADO'].includes(convite.status)) {
                throw new ErroAplicacao('Este convite já foi respondido.', 409, 'CONVITE_RESPONDIDO');
            }
            if (convite.compromisso_status !== 'CONFIRMADO' || new Date(convite.data_hora_inicio) <= new Date()) {
                throw new ErroAplicacao('Este compromisso não está mais disponível para resposta.', 409, 'CONVITE_EXPIRADO');
            }

            if (acao === 'ACEITAR') {
                if (this.compromissoRepositorio.temConflito(usuario.id, convite.data_hora_inicio, convite.data_hora_fim)) {
                    throw new ErroAplicacao('Você já tem um compromisso nesse horário. O convite continua pendente.', 409, 'CONFLITO_AGENDA');
                }
                this.compromissoRepositorio.adicionarParticipacao(usuario.id, convite.compromisso_id, 'ACEITO');
            }

            const status = acao === 'ACEITAR' ? 'ACEITO' : 'RECUSADO';
            if (!this.conviteRepositorio.salvarResposta(convite.id, status, acao === 'RECUSAR' ? motivoRecusa : null)) {
                throw new ErroAplicacao('Este convite já foi respondido.', 409, 'CONVITE_RESPONDIDO');
            }
            conexao.exec('COMMIT');
            return { id: convite.id, status, motivo_recusa: acao === 'RECUSAR' ? motivoRecusa : null };
        } catch (erro) {
            conexao.exec('ROLLBACK');
            throw erro;
        }
    }
}
