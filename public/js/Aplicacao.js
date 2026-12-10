import { Api } from './Api.js';
import { Utilitarios } from './Utilitarios.js';
import { AutenticacaoUI } from './AutenticacaoUI.js';
import { CalendarioUI } from './CalendarioUI.js';
import { ModalCompromisso } from './ModalCompromisso.js';
import { PainelComplementarUI } from './PainelComplementarUI.js';

class Aplicacao {
    constructor() {
        this.usuario = null;
        this.compromissos = [];
        this.categorias = [];
        this.convites = [];
        this.notificacoes = [];
        this.dataReferencia = new Date();
        this.diaSelecionado = Utilitarios.dataLocal();
        this.visao = 'semana';

        this.autenticacaoUI = new AutenticacaoUI(usuario => this.ativarUsuario(usuario));
        this.painelUI = new PainelComplementarUI();
        this.calendarioUI = new CalendarioUI(
            document.querySelector('#gradeCalendario'),
            document.querySelector('#listaCompromissosDia'),
            compromisso => this.abrirCompromisso(compromisso),
            id => this.abrirCancelamento(id),
            data => { this.diaSelecionado = data; }
        );
        this.modalCompromisso = new ModalCompromisso(() => this.aoSalvarCompromisso());
        this.configurarEventos();
    }

    configurarEventos() {
        document.querySelector('#botaoSair').addEventListener('click', () => this.sair());
        document.querySelector('#botaoNovoCompromisso').addEventListener('click', () => this.abrirNovoCompromisso());
        document.querySelector('#mesAnterior').addEventListener('click', () => this.mudarPeriodo(-1));
        document.querySelector('#mesSeguinte').addEventListener('click', () => this.mudarPeriodo(1));
        document.querySelector('#botaoHoje').addEventListener('click', () => this.irParaHoje());
        document.querySelector('#visaoSemana').addEventListener('click', () => this.alterarVisao('semana'));
        document.querySelector('#visaoMes').addEventListener('click', () => this.alterarVisao('mes'));

        document.querySelectorAll('.item-menu').forEach(botao => {
            botao.addEventListener('click', () => this.abrirTela(botao.dataset.tela));
        });

        document.querySelector('#formCancelamento').addEventListener('submit', evento => this.cancelarCompromisso(evento));
        document.querySelector('#listaConvites').addEventListener('click', evento => this.acionarConvite(evento));
        document.querySelector('#formRespostaConvite').addEventListener('submit', evento => this.recusarConvite(evento));
        document.querySelectorAll('[data-fechar-resposta]').forEach(botao => {
            botao.addEventListener('click', () => document.querySelector('#modalRespostaConvite').close());
        });
        document.querySelectorAll('[data-fechar-cancelamento]').forEach(botao => {
            botao.addEventListener('click', () => document.querySelector('#modalCancelamento').close());
        });
        document.querySelector('#consultarIndicadores').addEventListener('click', () => this.carregarIndicadores());
    }

    async iniciar() {
        try {
            const resposta = await Api.consultar('/api/auth/atual');
            await this.ativarUsuario(resposta.usuario);
        } catch {
            document.querySelector('#telaAutenticacao').classList.remove('oculto');
            document.querySelector('#telaAplicacao').classList.add('oculto');
        }
    }

    async ativarUsuario(usuario) {
        this.usuario = usuario;
        document.querySelector('#telaAutenticacao').classList.add('oculto');
        document.querySelector('#telaAplicacao').classList.remove('oculto');
        document.querySelector('#nomeUsuario').textContent = usuario.nome;
        document.querySelector('#emailUsuario').textContent = usuario.email;
        document.querySelector('#avatarUsuario').textContent = usuario.nome.charAt(0).toUpperCase();
        document.querySelector('#menuIndicadores').classList.toggle('oculto', usuario.perfil !== 'ADMIN');
        document.querySelectorAll('.item-menu:not(#menuIndicadores)').forEach(botao => {
            botao.classList.toggle('oculto', usuario.perfil === 'ADMIN');
        });
        document.querySelector('.rotulo-menu').classList.toggle('oculto', usuario.perfil === 'ADMIN');
        document.querySelector('.dica-lateral').classList.toggle('oculto', usuario.perfil === 'ADMIN');
        document.querySelector('.cabecalho-pagina .sobretitulo').textContent = usuario.perfil === 'ADMIN' ? 'PAINEL ADMINISTRATIVO' : 'SEU ESPAÇO PESSOAL';
        document.querySelector('#botaoNovoCompromisso').classList.toggle('oculto', usuario.perfil === 'ADMIN');
        if (usuario.perfil === 'ADMIN') {
            await this.abrirTela('indicadores');
            return;
        }
        await this.abrirTela('calendario');
        await this.carregarDados();
    }

    async carregarDados() {
        try {
            const [respostaCompromissos, respostaCategorias, respostaConvites, respostaNotificacoes] = await Promise.all([
                Api.consultar('/api/compromissos'),
                Api.consultar('/api/categorias'),
                Api.consultar('/api/convites'),
                Api.consultar('/api/notificacoes')
            ]);

            this.compromissos = respostaCompromissos.compromissos;
            this.categorias = respostaCategorias.categorias;
            this.convites = respostaConvites.convites;
            this.notificacoes = respostaNotificacoes.notificacoes;
            this.atualizarResumo();
            this.renderizarCalendario();
            this.painelUI.renderizarConvites(this.convites);
            this.painelUI.renderizarNotificacoes(this.notificacoes);
        } catch (erro) {
            this.mostrarAviso(erro.message);
        }
    }

    atualizarResumo() {
        const ativos = this.compromissos.filter(item => item.status === 'CONFIRMADO');
        const proximos = ativos.filter(item => new Date(item.data_hora_inicio) > new Date());
        document.querySelector('#totalCompromissos').textContent = ativos.length;
        document.querySelector('#totalProximos').textContent = proximos.length;
        document.querySelector('#totalConvites').textContent = this.convites.filter(item => item.papel === 'ENVIADO').length;
    }

    renderizarCalendario() {
        const referencia = Utilitarios.dataLocal(this.dataReferencia);
        this.calendarioUI.atualizar(this.compromissos, referencia, this.diaSelecionado, this.visao);
        const opcoes = this.visao === 'mes'
            ? { month: 'long', year: 'numeric' }
            : { day: '2-digit', month: 'short', year: 'numeric' };
        const rotulo = new Intl.DateTimeFormat('pt-BR', opcoes).format(this.dataReferencia);
        document.querySelector('#rotuloPeriodo').textContent = this.visao === 'mes'
            ? rotulo.charAt(0).toUpperCase() + rotulo.slice(1)
            : this.rotuloSemana();
        document.querySelector('#visaoSemana').classList.toggle('ativa', this.visao === 'semana');
        document.querySelector('#visaoMes').classList.toggle('ativa', this.visao === 'mes');
    }

    rotuloSemana() {
        const inicio = new Date(this.dataReferencia);
        const deslocamento = (inicio.getDay() + 6) % 7;
        inicio.setDate(inicio.getDate() - deslocamento);
        const fim = new Date(inicio);
        fim.setDate(inicio.getDate() + 6);
        const primeiro = Utilitarios.formatarData(inicio.toISOString(), { day: '2-digit', month: 'short' });
        const ultimo = Utilitarios.formatarData(fim.toISOString(), { day: '2-digit', month: 'short', year: 'numeric' });
        return `${primeiro} – ${ultimo}`;
    }

    mudarPeriodo(direcao) {
        if (this.visao === 'mes') {
            this.dataReferencia.setMonth(this.dataReferencia.getMonth() + direcao);
        } else {
            this.dataReferencia.setDate(this.dataReferencia.getDate() + direcao * 7);
        }
        this.diaSelecionado = Utilitarios.dataLocal(this.dataReferencia);
        this.renderizarCalendario();
    }

    irParaHoje() {
        this.dataReferencia = new Date();
        this.diaSelecionado = Utilitarios.dataLocal();
        this.renderizarCalendario();
    }

    alterarVisao(visao) {
        this.visao = visao;
        this.renderizarCalendario();
    }

    async abrirNovoCompromisso() {
        await this.modalCompromisso.abrir(this.categorias, this.diaSelecionado);
    }

    async abrirCompromisso(compromisso) {
        const convites = this.convites.filter(convite => convite.papel === 'ENVIADO' && convite.compromisso_id === compromisso.id);
        await this.modalCompromisso.abrir(this.categorias, this.diaSelecionado, compromisso, convites);
    }

    acionarConvite(evento) {
        const botao = evento.target.closest('[data-acao-convite]');
        if (!botao) return;
        const conviteId = botao.dataset.conviteId;
        if (botao.dataset.acaoConvite === 'ACEITAR') {
            this.responderConvite(conviteId, 'ACEITAR');
            return;
        }
        document.querySelector('#idConviteResposta').value = conviteId;
        document.querySelector('#motivoRecusaConvite').value = '';
        document.querySelector('#erroRespostaConvite').textContent = '';
        document.querySelector('#modalRespostaConvite').showModal();
    }

    async recusarConvite(evento) {
        evento.preventDefault();
        const conviteId = document.querySelector('#idConviteResposta').value;
        const motivo = document.querySelector('#motivoRecusaConvite').value;
        await this.responderConvite(conviteId, 'RECUSAR', motivo, '#erroRespostaConvite');
    }

    async responderConvite(conviteId, acao, motivo = '', seletorErro = null) {
        try {
            await Api.atualizar(`/api/convites/${conviteId}/responder`, { acao, motivo });
            document.querySelector('#modalRespostaConvite').close();
            this.mostrarAviso(acao === 'ACEITAR' ? 'Convite aceito; o compromisso foi adicionado à sua agenda.' : 'Recusa enviada ao organizador.');
            await this.carregarDados();
        } catch (erro) {
            if (seletorErro) document.querySelector(seletorErro).textContent = erro.message;
            else this.mostrarAviso(erro.message);
        }
    }

    abrirCancelamento(id) {
        document.querySelector('#idCancelamento').value = id;
        document.querySelector('#motivoCancelamento').value = '';
        document.querySelector('#erroCancelamento').textContent = '';
        document.querySelector('#modalCancelamento').showModal();
    }

    async cancelarCompromisso(evento) {
        evento.preventDefault();
        const id = document.querySelector('#idCancelamento').value;
        const motivo = document.querySelector('#motivoCancelamento').value;
        try {
            await Api.atualizar(`/api/compromissos/${id}/cancelar`, { motivo });
            document.querySelector('#modalCancelamento').close();
            this.mostrarAviso('Compromisso cancelado. O registro foi mantido no histórico.');
            await this.carregarDados();
        } catch (erro) {
            document.querySelector('#erroCancelamento').textContent = erro.message;
        }
    }

    async aoSalvarCompromisso(eraEdicao) {
        this.mostrarAviso(eraEdicao ? 'Compromisso reagendado com sucesso.' : 'Compromisso criado com sucesso.');
        await this.carregarDados();
    }

    async abrirTela(tela) {
        const telas = ['calendario', 'convites', 'notificacoes', 'indicadores'];
        if (tela === 'indicadores' && this.usuario.perfil !== 'ADMIN') return;
        if (this.usuario.perfil === 'ADMIN' && tela !== 'indicadores') return;

        for (const nome of telas) {
            document.querySelector(`#tela${nome.charAt(0).toUpperCase()}${nome.slice(1)}`).classList.toggle('oculto', nome !== tela);
        }
        document.querySelectorAll('.item-menu').forEach(botao => {
            botao.classList.toggle('ativo', botao.dataset.tela === tela);
        });

        const titulos = {
            calendario: 'Calendário',
            convites: 'Convites',
            notificacoes: 'Notificações',
            indicadores: 'Indicadores'
        };
        document.querySelector('#tituloPagina').textContent = titulos[tela];
        document.querySelector('#botaoNovoCompromisso').classList.toggle('oculto', tela !== 'calendario');

        if (tela === 'indicadores') {
            this.preencherPeriodoIndicadores();
            await this.carregarIndicadores();
        }
    }

    preencherPeriodoIndicadores() {
        const hoje = new Date();
        const primeiroDia = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
        document.querySelector('#inicioIndicadores').value = Utilitarios.dataLocal(primeiroDia);
        document.querySelector('#fimIndicadores').value = Utilitarios.dataLocal(hoje);
    }

    async carregarIndicadores() {
        const inicio = document.querySelector('#inicioIndicadores').value;
        const fim = document.querySelector('#fimIndicadores').value;
        try {
            const resposta = await Api.consultar(`/api/indicadores?inicio=${inicio}&fim=${fim}`);
            this.painelUI.renderizarIndicadores(resposta.indicadores, inicio, fim);
        } catch (erro) {
            this.mostrarAviso(erro.message);
        }
    }

    async sair() {
        try {
            await Api.enviar('/api/auth/sair', {});
        } finally {
            this.usuario = null;
            document.querySelector('#telaAplicacao').classList.add('oculto');
            document.querySelector('#telaAutenticacao').classList.remove('oculto');
            document.querySelector('#abaEntrar').click();
        }
    }

    mostrarAviso(mensagem) {
        const aviso = document.querySelector('#avisoToast');
        aviso.textContent = mensagem;
        aviso.classList.add('visivel');
        clearTimeout(this.temporizadorAviso);
        this.temporizadorAviso = setTimeout(() => aviso.classList.remove('visivel'), 3200);
    }
}

const aplicacao = new Aplicacao();
aplicacao.iniciar();
