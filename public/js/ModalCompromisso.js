import { Api } from './Api.js';
import { Utilitarios } from './Utilitarios.js';

export class ModalCompromisso {
    constructor(aoSalvar) {
        this.aoSalvar = aoSalvar;
        this.modal = document.querySelector('#modalCompromisso');
        this.formulario = document.querySelector('#formCompromisso');
        this.id = null;
        this.categorias = [];

        this.formulario.addEventListener('submit', evento => this.salvar(evento));
        document.querySelector('#dataCompromisso').addEventListener('change', () => this.carregarHorarios());
        document.querySelector('#duracaoCompromisso').addEventListener('change', () => this.carregarHorarios());
        document.querySelector('#fecharModal').addEventListener('click', () => this.modal.close());
        document.querySelector('#cancelarModal').addEventListener('click', () => this.modal.close());
    }

    async abrir(categorias, dataInicial = Utilitarios.dataLocal(), compromisso = null, convites = []) {
        this.categorias = categorias;
        this.id = compromisso?.id || null;
        this.formulario.reset();
        document.querySelector('#erroCompromisso').textContent = '';
        document.querySelector('#compromissoId').value = this.id || '';
        document.querySelector('#tituloModal').textContent = this.id ? 'Reagendar compromisso' : 'Novo compromisso';
        document.querySelector('#salvarCompromisso').textContent = this.id ? 'Salvar novo horário' : 'Salvar compromisso';
        document.querySelector('#blocoConvites').classList.toggle('oculto', Boolean(this.id));
        const blocoRespostas = document.querySelector('#blocoRespostasConvite');
        blocoRespostas.classList.toggle('oculto', !this.id || convites.length === 0);
        document.querySelector('#respostasConvite').innerHTML = convites.map(convite => {
            const status = { PENDENTE: 'Aguardando resposta', ACEITO: 'Aceito', RECUSADO: 'Recusado' }[convite.status] || convite.status;
            const classe = convite.status === 'RECUSADO' ? 'falha' : convite.status === 'ACEITO' ? 'sucesso' : 'pendente';
            return `<article class="resposta-convite-item"><div><strong>${Utilitarios.escapar(convite.email_convidado)}</strong><span class="etiqueta-status ${classe}">${status}</span></div>${convite.motivo_recusa ? `<p>Motivo: ${Utilitarios.escapar(convite.motivo_recusa)}</p>` : ''}</article>`;
        }).join('');

        const seletorCategorias = document.querySelector('#categoriaCompromisso');
        seletorCategorias.innerHTML = '<option value="">Sem categoria</option>' + categorias.map(categoria =>
            `<option value="${categoria.id}">${Utilitarios.escapar(categoria.nome)}</option>`
        ).join('');

        document.querySelector('#dataCompromisso').value = compromisso
            ? Utilitarios.dataHoraLocal(compromisso.data_hora_inicio).data
            : dataInicial;
        document.querySelector('#tituloCompromisso').value = compromisso?.titulo || '';
        document.querySelector('#duracaoCompromisso').value = compromisso
            ? String(Math.round((new Date(compromisso.data_hora_fim) - new Date(compromisso.data_hora_inicio)) / 60_000))
            : '60';
        document.querySelector('#categoriaCompromisso').value = compromisso?.categoria_id || '';
        document.querySelector('#localCompromisso').value = compromisso?.local || '';
        document.querySelector('#descricaoCompromisso').value = compromisso?.descricao || '';
        document.querySelector('#emailsConvidados').value = '';

        await this.carregarHorarios(compromisso ? Utilitarios.dataHoraLocal(compromisso.data_hora_inicio).hora : null);
        this.modal.showModal();
    }

    async carregarHorarios(horarioSelecionado = null) {
        const data = document.querySelector('#dataCompromisso').value;
        const duracao = document.querySelector('#duracaoCompromisso').value;
        const seletor = document.querySelector('#horaCompromisso');
        if (!data) return;

        seletor.innerHTML = '<option value="">Carregando horários...</option>';
        try {
            const parametros = new URLSearchParams({ data, duracao });
            if (this.id) parametros.set('ignorarId', this.id);
            const resposta = await Api.consultar(`/api/disponibilidade?${parametros}`);

            if (resposta.horarios.length === 0) {
                seletor.innerHTML = '<option value="">Nenhum horário livre neste dia</option>';
                return;
            }

            seletor.innerHTML = resposta.horarios.map(horario =>
                `<option value="${Utilitarios.formatarHora(horario.inicio)}">${horario.horario}</option>`
            ).join('');

            if (horarioSelecionado && resposta.horarios.some(item => item.horario === horarioSelecionado)) {
                seletor.value = horarioSelecionado;
            }
        } catch (erro) {
            seletor.innerHTML = '<option value="">Não foi possível consultar os horários</option>';
            document.querySelector('#erroCompromisso').textContent = erro.message;
        }
    }

    async salvar(evento) {
        evento.preventDefault();
        const botao = document.querySelector('#salvarCompromisso');
        const mensagem = document.querySelector('#erroCompromisso');
        mensagem.textContent = '';
        botao.disabled = true;
        botao.textContent = 'Salvando...';

        const emailsConvidados = document.querySelector('#emailsConvidados').value
            .split(/[\n,;]+/).map(email => email.trim()).filter(Boolean);
        const dados = {
            titulo: document.querySelector('#tituloCompromisso').value,
            data: document.querySelector('#dataCompromisso').value,
            hora: document.querySelector('#horaCompromisso').value,
            duracao: Number(document.querySelector('#duracaoCompromisso').value),
            categoriaId: document.querySelector('#categoriaCompromisso').value || null,
            local: document.querySelector('#localCompromisso').value,
            descricao: document.querySelector('#descricaoCompromisso').value,
            emailsConvidados
        };

        try {
            if (this.id) {
                await Api.atualizar(`/api/compromissos/${this.id}/reagendar`, dados);
            } else {
                await Api.enviar('/api/compromissos', dados);
            }
            this.modal.close();
            await this.aoSalvar(Boolean(this.id));
        } catch (erro) {
            mensagem.textContent = erro.message;
        } finally {
            botao.disabled = false;
            botao.textContent = this.id ? 'Salvar novo horário' : 'Salvar compromisso';
        }
    }
}
