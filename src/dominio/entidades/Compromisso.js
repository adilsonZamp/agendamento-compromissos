import { ErroAplicacao } from '../erros/ErroAplicacao.js';

export class Compromisso {
    constructor(dados) {
        this.id = dados.id;
        this.usuarioId = dados.usuarioId;
        this.categoriaId = dados.categoriaId || null;
        this.titulo = dados.titulo;
        this.descricao = dados.descricao || null;
        this.inicio = dados.inicio;
        this.fim = dados.fim;
        this.local = dados.local || null;
        this.status = dados.status || 'CONFIRMADO';
        this.dataCriacao = dados.dataCriacao;
        this.dataAtualizacao = dados.dataAtualizacao;
        this.dataCancelamento = dados.dataCancelamento || null;
        this.motivoCancelamento = dados.motivoCancelamento || null;
    }

    static criar(dados) {
        if (!dados.titulo || dados.titulo.trim().length < 2) {
            throw new ErroAplicacao('Informe um título com pelo menos 2 caracteres.');
        }

        const inicio = new Date(dados.inicio);
        const fim = new Date(dados.fim);

        if (Number.isNaN(inicio.getTime()) || Number.isNaN(fim.getTime()) || fim <= inicio) {
            throw new ErroAplicacao('A data e o horário do compromisso são inválidos.');
        }

        if (inicio <= new Date()) {
            throw new ErroAplicacao('O compromisso deve começar no futuro.');
        }

        return new Compromisso(dados);
    }

    static carregar(registro) {
        return new Compromisso({
            id: registro.id,
            usuarioId: registro.usuario_id,
            categoriaId: registro.categoria_id,
            titulo: registro.titulo,
            descricao: registro.descricao,
            inicio: registro.data_hora_inicio,
            fim: registro.data_hora_fim,
            local: registro.local,
            status: registro.status,
            dataCriacao: registro.data_criacao,
            dataAtualizacao: registro.data_atualizacao,
            dataCancelamento: registro.data_cancelamento,
            motivoCancelamento: registro.motivo_cancelamento
        });
    }

    reagendar(novoInicio, novoFim) {
        const inicio = new Date(novoInicio);
        const fim = new Date(novoFim);

        if (this.status !== 'CONFIRMADO') {
            throw new ErroAplicacao('Somente compromissos confirmados podem ser reagendados.');
        }
        if (inicio <= new Date() || Number.isNaN(inicio.getTime()) || fim <= inicio) {
            throw new ErroAplicacao('Informe um novo horário futuro e válido.');
        }

        this.inicio = novoInicio;
        this.fim = novoFim;
        this.dataAtualizacao = new Date().toISOString();
    }

    cancelar(motivo = null) {
        if (this.status !== 'CONFIRMADO') {
            throw new ErroAplicacao('Este compromisso já está cancelado.');
        }
        if (new Date(this.inicio) <= new Date()) {
            throw new ErroAplicacao('Não é permitido cancelar um compromisso que já começou ou passou.');
        }

        this.status = 'CANCELADO';
        this.dataCancelamento = new Date().toISOString();
        this.motivoCancelamento = motivo || null;
        this.dataAtualizacao = this.dataCancelamento;
    }
}
