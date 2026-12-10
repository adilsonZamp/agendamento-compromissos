import { randomUUID } from 'node:crypto';
import { Compromisso } from '../../dominio/entidades/Compromisso.js';
import { DataHorario } from '../../dominio/servicos/DataHorario.js';
import { PoliticaCancelamento } from '../../dominio/politicas/PoliticaCancelamento.js';
import { ErroAplicacao } from '../../dominio/erros/ErroAplicacao.js';

export class CompromissoService {
    constructor(compromissoRepositorio, agendaRepositorio, categoriaRepositorio, conviteService, interacaoRepositorio, publicadorEventos) {
        this.compromissoRepositorio = compromissoRepositorio;
        this.agendaRepositorio = agendaRepositorio;
        this.categoriaRepositorio = categoriaRepositorio;
        this.conviteService = conviteService;
        this.interacaoRepositorio = interacaoRepositorio;
        this.publicadorEventos = publicadorEventos;
        this.politicaCancelamento = new PoliticaCancelamento();
    }

    listar(usuario, filtros) {
        return this.agendaRepositorio.listarPorUsuario(usuario.id, filtros);
    }

    criar(usuario, dados) {
        const duracao = Number(dados.duracao || 60);
        this.validarDuracao(duracao);
        this.conviteService.validarEmails(dados.emailsConvidados);
        const inicio = DataHorario.criarIso(dados.data, dados.hora);
        const fim = DataHorario.somarMinutos(inicio, duracao);
        this.validarFaixaDeHorario(dados.hora, duracao);

        if (dados.categoriaId && !this.categoriaRepositorio.buscarDoUsuario(dados.categoriaId, usuario.id)) {
            throw new ErroAplicacao('A categoria selecionada não existe.', 404, 'CATEGORIA_NAO_ENCONTRADA');
        }

        const agora = new Date().toISOString();
        const compromisso = Compromisso.criar({
            id: randomUUID(),
            usuarioId: usuario.id,
            categoriaId: dados.categoriaId || null,
            titulo: dados.titulo,
            descricao: dados.descricao,
            inicio,
            fim,
            local: dados.local,
            dataCriacao: agora,
            dataAtualizacao: agora
        });

        let salvo;
        try {
            salvo = this.compromissoRepositorio.criar(compromisso);
        } catch (erro) {
            if (erro.message === 'HORARIO_OCUPADO') {
                throw new ErroAplicacao('Este horário não está mais disponível.', 409, 'HORARIO_OCUPADO');
            }
            throw erro;
        }

        const convites = this.conviteService.convidar(salvo, dados.emailsConvidados, dados.mensagemConvite);
        this.interacaoRepositorio.registrar(usuario.id, 'COMPROMISSO_CRIADO', salvo.id);
        this.publicadorEventos.publicar({ tipo: 'COMPROMISSO_CRIADO', compromissoId: salvo.id });

        return { ...salvo, convites };
    }

    reagendar(usuario, compromissoId, dados) {
        const atual = this.compromissoRepositorio.buscarCompromissoDoResponsavel(compromissoId, usuario.id);
        if (!atual) throw new ErroAplicacao('Compromisso não encontrado.', 404, 'NAO_ENCONTRADO');
        if (new Date(atual.data_hora_inicio) <= new Date()) {
            throw new ErroAplicacao('Somente compromissos futuros podem ser reagendados.');
        }

        const duracaoAtual = Math.round(
            (new Date(atual.data_hora_fim) - new Date(atual.data_hora_inicio)) / 60_000
        );
        const duracao = Number(dados.duracao || duracaoAtual);
        this.validarDuracao(duracao);
        const inicio = DataHorario.criarIso(dados.data, dados.hora);
        const fim = DataHorario.somarMinutos(inicio, duracao);
        this.validarFaixaDeHorario(dados.hora, duracao);

        const entidade = Compromisso.carregar(atual);
        entidade.reagendar(inicio, fim);

        let atualizado;
        try {
            atualizado = this.compromissoRepositorio.reagendar(compromissoId, usuario.id, inicio, fim);
        } catch (erro) {
            this.tratarErroRepositorio(erro);
        }

        this.interacaoRepositorio.registrar(usuario.id, 'COMPROMISSO_REAGENDADO', compromissoId);
        this.publicadorEventos.publicar({ tipo: 'COMPROMISSO_REAGENDADO', compromissoId });
        return atualizado;
    }

    cancelar(usuario, compromissoId, motivo) {
        const atual = this.agendaRepositorio.buscarPorId(compromissoId, usuario.id);
        if (!atual) throw new ErroAplicacao('Compromisso não encontrado.', 404, 'NAO_ENCONTRADO');
        this.politicaCancelamento.podeCancelar(atual);
        const entidade = Compromisso.carregar(atual);
        entidade.cancelar(motivo);

        let cancelado;
        try {
            cancelado = this.compromissoRepositorio.cancelar(compromissoId, usuario.id, motivo);
        } catch (erro) {
            this.tratarErroRepositorio(erro);
        }

        this.interacaoRepositorio.registrar(usuario.id, 'COMPROMISSO_CANCELADO', compromissoId);
        this.publicadorEventos.publicar({ tipo: 'COMPROMISSO_CANCELADO', compromissoId });
        return cancelado;
    }

    validarDuracao(duracao) {
        if (![30, 60, 90, 120].includes(duracao)) {
            throw new ErroAplicacao('Selecione uma duração de 30, 60, 90 ou 120 minutos.');
        }
    }

    validarFaixaDeHorario(hora, duracao) {
        const [horas, minutos] = hora.split(':').map(Number);
        const minutosDoDia = horas * 60 + minutos;
        if (minutosDoDia < 8 * 60 || minutosDoDia + duracao > 20 * 60 || minutos % 30 !== 0) {
            throw new ErroAplicacao('Os compromissos devem começar entre 08:00 e 19:30, em intervalos de 30 minutos, e terminar até 20:00.');
        }
    }

    tratarErroRepositorio(erro) {
        const mensagens = {
            HORARIO_OCUPADO: ['Este horário não está mais disponível.', 409, 'HORARIO_OCUPADO'],
            HORARIO_PARTICIPANTE_OCUPADO: ['O novo horário conflita com a agenda de um participante.', 409, 'HORARIO_PARTICIPANTE_OCUPADO'],
            COMPROMISSO_NAO_ENCONTRADO: ['Compromisso não encontrado.', 404, 'NAO_ENCONTRADO'],
            COMPROMISSO_CANCELADO: ['Este compromisso já está cancelado.', 409, 'COMPROMISSO_CANCELADO']
        };

        const dados = mensagens[erro.message];
        if (dados) throw new ErroAplicacao(...dados);
        throw erro;
    }
}
