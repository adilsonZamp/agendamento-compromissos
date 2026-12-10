import { Utilitarios } from './Utilitarios.js';

export class CalendarioUI {
    constructor(elementoGrade, elementoLista, aoEditar, aoCancelar, aoSelecionarDia) {
        this.elementoGrade = elementoGrade;
        this.elementoLista = elementoLista;
        this.aoEditar = aoEditar;
        this.aoCancelar = aoCancelar;
        this.aoSelecionarDia = aoSelecionarDia;
        this.compromissos = [];
        this.dataReferencia = new Date();
        this.diaSelecionado = Utilitarios.dataLocal();
        this.visao = 'semana';

        this.elementoGrade.addEventListener('click', evento => this.tratarClique(evento));
        this.elementoLista.addEventListener('click', evento => this.tratarAcao(evento));
    }

    atualizar(compromissos, dataReferencia, diaSelecionado, visao) {
        this.compromissos = compromissos;
        this.dataReferencia = new Date(`${dataReferencia}T12:00:00`);
        this.diaSelecionado = diaSelecionado;
        this.visao = visao;
        this.renderizar();
    }

    renderizar() {
        const dias = this.visao === 'mes' ? this.obterDiasDoMes() : this.obterDiasDaSemana();
        const nomesDias = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
        const cabecalho = `<div class="cabecalho-dias">${nomesDias.map(nome => `<span>${nome}</span>`).join('')}</div>`;
        const conteudo = dias.map(dia => this.renderizarDia(dia)).join('');
        this.elementoGrade.innerHTML = `${cabecalho}<div class="grade-dias">${conteudo}</div>`;
        this.renderizarListaDoDia();
    }

    obterDiasDaSemana() {
        const data = new Date(this.dataReferencia);
        const diaSemana = (data.getDay() + 6) % 7;
        data.setDate(data.getDate() - diaSemana);
        return Array.from({ length: 7 }, (_, indice) => {
            const dia = new Date(data);
            dia.setDate(data.getDate() + indice);
            return dia;
        });
    }

    obterDiasDoMes() {
        const primeiroDia = new Date(this.dataReferencia.getFullYear(), this.dataReferencia.getMonth(), 1);
        const deslocamento = (primeiroDia.getDay() + 6) % 7;
        primeiroDia.setDate(primeiroDia.getDate() - deslocamento);
        return Array.from({ length: 42 }, (_, indice) => {
            const dia = new Date(primeiroDia);
            dia.setDate(primeiroDia.getDate() + indice);
            return dia;
        });
    }

    renderizarDia(data) {
        const chaveData = Utilitarios.dataLocal(data);
        const eventos = this.compromissos.filter(item =>
            Utilitarios.dataHoraLocal(item.data_hora_inicio).data === chaveData
        );
        const foraPeriodo = this.visao === 'mes' && data.getMonth() !== this.dataReferencia.getMonth();
        const classes = [
            'dia-calendario',
            foraPeriodo ? 'fora-periodo' : '',
            chaveData === this.diaSelecionado ? 'selecionado' : '',
            chaveData === Utilitarios.dataLocal() ? 'hoje' : ''
        ].filter(Boolean).join(' ');
        const quantidadeVisivel = this.visao === 'mes' ? 2 : 4;
        const eventosHtml = eventos.slice(0, quantidadeVisivel).map(compromisso => {
            const estado = compromisso.status === 'CANCELADO'
                ? 'cancelado'
                : compromisso.papel === 'CONVIDADO' ? 'convidado' : '';
            const horario = Utilitarios.formatarHora(compromisso.data_hora_inicio);
            return `<button class="evento-calendario ${estado}" type="button" data-evento="${compromisso.id}" title="${Utilitarios.escapar(compromisso.titulo)}">${horario} ${Utilitarios.escapar(compromisso.titulo)}</button>`;
        }).join('');
        const restantes = eventos.length > quantidadeVisivel
            ? `<span class="mais-eventos">+${eventos.length - quantidadeVisivel} outros</span>` : '';

        return `<div class="${classes}" data-dia="${chaveData}">
            <span class="numero-dia">${data.getDate()}</span>${eventosHtml}${restantes}
        </div>`;
    }

    renderizarListaDoDia() {
        const eventos = this.compromissos
            .filter(item => Utilitarios.dataHoraLocal(item.data_hora_inicio).data === this.diaSelecionado)
            .sort((a, b) => a.data_hora_inicio.localeCompare(b.data_hora_inicio));

        document.querySelector('#rotuloDiaSelecionado').textContent = new Intl.DateTimeFormat('pt-BR', {
            weekday: 'long', day: '2-digit', month: 'long'
        }).format(new Date(`${this.diaSelecionado}T12:00:00`));
        document.querySelector('#quantidadeDia').textContent = `${eventos.length} ${eventos.length === 1 ? 'compromisso' : 'compromissos'}`;

        if (eventos.length === 0) {
            this.elementoLista.innerHTML = '<div class="estado-vazio">Nenhum compromisso para este dia.</div>';
            return;
        }

        this.elementoLista.innerHTML = eventos.map(compromisso => {
            const convidado = compromisso.papel === 'CONVIDADO';
            const cancelado = compromisso.status === 'CANCELADO';
            const classes = [convidado ? 'convidado' : '', cancelado ? 'cancelado' : ''].filter(Boolean).join(' ');
            const horario = `${Utilitarios.formatarHora(compromisso.data_hora_inicio)} – ${Utilitarios.formatarHora(compromisso.data_hora_fim)}`;
            const responsavel = convidado ? `Com ${Utilitarios.escapar(compromisso.responsavel_nome)}` : 'Criado por você';
            const local = compromisso.local ? ` · ${Utilitarios.escapar(compromisso.local)}` : '';
            const botoes = !convidado && !cancelado && new Date(compromisso.data_hora_inicio) > new Date()
                ? `<div class="acoes-compromisso"><button class="botao-acao" type="button" data-reagendar="${compromisso.id}">Reagendar</button><button class="botao-acao" type="button" data-cancelar="${compromisso.id}">Cancelar</button></div>`
                : '';
            return `<article class="item-compromisso ${classes}">
                <div class="horario-compromisso">${horario}</div>
                <div class="linha-compromisso"></div>
                <div class="detalhe-compromisso"><strong>${Utilitarios.escapar(compromisso.titulo)}</strong><span>${responsavel}${local} · ${cancelado ? 'Cancelado' : compromisso.categoria_nome || 'Sem categoria'}</span></div>
                ${botoes}
            </article>`;
        }).join('');
    }

    tratarClique(evento) {
        const botaoEvento = evento.target.closest('[data-evento]');
        if (botaoEvento) {
            const compromisso = this.compromissos.find(item => item.id === botaoEvento.dataset.evento);
            if (compromisso && compromisso.papel === 'RESPONSAVEL' && compromisso.status === 'CONFIRMADO') {
                this.aoEditar(compromisso);
            }
            return;
        }

        const dia = evento.target.closest('[data-dia]');
        if (dia) {
            this.diaSelecionado = dia.dataset.dia;
            this.aoSelecionarDia(this.diaSelecionado);
            this.renderizar();
        }
    }

    tratarAcao(evento) {
        const botaoReagendar = evento.target.closest('[data-reagendar]');
        const botaoCancelar = evento.target.closest('[data-cancelar]');
        if (botaoReagendar) {
            const compromisso = this.compromissos.find(item => item.id === botaoReagendar.dataset.reagendar);
            if (compromisso) this.aoEditar(compromisso);
        }
        if (botaoCancelar) this.aoCancelar(botaoCancelar.dataset.cancelar);
    }
}
