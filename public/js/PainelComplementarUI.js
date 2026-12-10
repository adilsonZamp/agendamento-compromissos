import { Utilitarios } from './Utilitarios.js';

export class PainelComplementarUI {
    renderizarConvites(convites) {
        const elemento = document.querySelector('#listaConvites');
        if (convites.length === 0) {
            elemento.innerHTML = '<div class="estado-vazio">Você ainda não enviou convites.</div>';
            return;
        }

        elemento.innerHTML = `
            <div class="linha-tabela cabecalho-tabela">
                <div><strong>Participante</strong></div><div><strong>Compromisso</strong></div>
                <div><strong>Data</strong></div><div><strong>Situação</strong></div>
            </div>
            ${convites.map(convite => `
                <div class="linha-tabela">
                    <div><strong>${convite.papel === 'ENVIADO' ? `Para: ${Utilitarios.escapar(convite.email_convidado)}` : `De: ${Utilitarios.escapar(convite.responsavel_nome)}`}</strong><span>${Utilitarios.formatarData(convite.data_envio, { day: '2-digit', month: 'short', year: 'numeric' })}</span></div>
                    <div><strong>${Utilitarios.escapar(convite.compromisso_titulo)}</strong><span>${Utilitarios.formatarData(convite.data_hora_inicio, { day: '2-digit', month: 'short', year: 'numeric' })} · ${Utilitarios.formatarHora(convite.data_hora_inicio)}</span></div>
                    <div><strong>${Utilitarios.escapar(convite.status)}</strong></div>
                    <div><span class="etiqueta-status ${this.classeStatus(convite.status)}">${this.rotuloStatus(convite.status)}</span></div>
                </div>
            `).join('')}`;
    }

    renderizarNotificacoes(notificacoes) {
        const elemento = document.querySelector('#listaNotificacoes');
        if (notificacoes.length === 0) {
            elemento.innerHTML = '<div class="estado-vazio">Nenhuma tentativa de notificação registrada.</div>';
            return;
        }

        elemento.innerHTML = `
            <div class="linha-tabela">
                <div><strong>Tipo</strong></div><div><strong>Destinatário</strong></div>
                <div><strong>Data</strong></div><div><strong>Resultado</strong></div>
            </div>
            ${notificacoes.map(notificacao => `
                <div class="linha-tabela">
                    <div><strong>${Utilitarios.escapar(notificacao.tipo.replaceAll('_', ' '))}</strong><span>${Utilitarios.escapar(notificacao.canal)}</span></div>
                    <div><strong>${Utilitarios.escapar(notificacao.destinatario)}</strong></div>
                    <div><strong>${Utilitarios.formatarData(notificacao.data_criacao, { day: '2-digit', month: 'short', year: 'numeric' })}</strong><span>${Utilitarios.formatarHora(notificacao.data_criacao)}</span></div>
                    <div><span class="etiqueta-status ${notificacao.resultado === 'FALHA_SIMULADA' ? 'falha' : 'sucesso'}">${Utilitarios.escapar(notificacao.resultado.replaceAll('_', ' '))}</span></div>
                </div>
            `).join('')}`;
    }

    renderizarIndicadores(indicadores) {
        const cartoes = [
            ['Usuários cadastrados', indicadores.totalUsuarios],
            ['Compromissos criados', indicadores.totalCompromissosCriados],
            ['Confirmados no período', indicadores.totalConfirmados],
            ['Cancelamentos', indicadores.totalCancelados],
            ['Convites enviados', indicadores.totalConvites]
        ];

        document.querySelector('#cartoesIndicadores').innerHTML = cartoes.map(([rotulo, total]) => `
            <article class="indicador-cartao"><span>${rotulo}</span><strong>${total}</strong></article>
        `).join('');

        const elemento = document.querySelector('#listaInteracoes');
        if (indicadores.interacoes.length === 0) {
            elemento.innerHTML = '<div class="estado-vazio">Nenhuma interação registrada no período.</div>';
            return;
        }

        elemento.innerHTML = indicadores.interacoes.map(interacao => `
            <div class="linha-tabela">
                <div><strong>${Utilitarios.escapar(interacao.tipo.replaceAll('_', ' '))}</strong></div>
                <div><strong>${interacao.total}</strong><span>registros</span></div>
            </div>
        `).join('');
    }

    rotuloStatus(status) {
        const rotulos = {
            PENDENTE_ENVIO_SIMULADO: 'Envio simulado',
            RESERVADO_NA_AGENDA: 'Na agenda do convidado',
            CONFLITO_AGENDA: 'Conflito de agenda'
        };
        return rotulos[status] || status.replaceAll('_', ' ');
    }

    classeStatus(status) {
        if (status === 'CONFLITO_AGENDA') return 'conflito';
        if (status === 'PENDENTE_ENVIO_SIMULADO') return 'pendente';
        return 'sucesso';
    }
}
