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
                <div><strong>Estado do convite</strong></div><div><strong>Ações</strong></div>
            </div>
            ${convites.map(convite => `
                <div class="linha-tabela">
                    <div><strong>${convite.papel === 'ENVIADO' ? `Para: ${Utilitarios.escapar(convite.email_convidado)}` : `De: ${Utilitarios.escapar(convite.responsavel_nome)}`}</strong><span>${Utilitarios.formatarData(convite.data_envio, { day: '2-digit', month: 'short', year: 'numeric' })}</span></div>
                    <div><strong>${Utilitarios.escapar(convite.compromisso_titulo)}</strong><span>${Utilitarios.formatarData(convite.data_hora_inicio, { day: '2-digit', month: 'short', year: 'numeric' })} · ${Utilitarios.formatarHora(convite.data_hora_inicio)}</span></div>
                    <div><span class="etiqueta-status ${this.classeStatus(convite.status)}">${this.rotuloStatus(convite.status)}</span>${convite.status === 'RECUSADO' && convite.papel === 'ENVIADO' ? `<span class="motivo-recusa-convite">Motivo: ${Utilitarios.escapar(convite.motivo_recusa || 'Não informado')}</span>` : ''}</div>
                    <div>${convite.papel === 'RECEBIDO' && ['PENDENTE', 'PENDENTE_ENVIO_SIMULADO'].includes(convite.status)
                        ? `<div class="acoes-convite"><button class="botao botao-primario botao-menor" type="button" data-acao-convite="ACEITAR" data-convite-id="${Utilitarios.escapar(convite.id)}">Aceitar</button><button class="botao botao-secundario botao-menor" type="button" data-acao-convite="RECUSAR" data-convite-id="${Utilitarios.escapar(convite.id)}">Recusar</button></div>`
                        : `<span>${convite.data_resposta ? `Respondido em ${Utilitarios.formatarData(convite.data_resposta, { day: '2-digit', month: 'short' })}` : `Enviado ${Utilitarios.formatarData(convite.data_envio, { day: '2-digit', month: 'short' })}`}</span>`}</div>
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

    renderizarIndicadores(indicadores, inicio, fim) {
        const numero = valor => new Intl.NumberFormat('pt-BR').format(valor || 0);
        const cartoes = [
            ['Usuários ativos', indicadores.usuariosAtivos, 'Contas habilitadas'],
            ['Novos usuários', indicadores.novosUsuarios, 'No período selecionado'],
            ['Compromissos criados', indicadores.totalCompromissosCriados, 'No período selecionado'],
            ['Confirmados', indicadores.totalConfirmados, 'Com data no período'],
            ['Cancelamentos', indicadores.totalCancelados, `${indicadores.taxaCancelamento}% dos criados`],
            ['Convites enviados', indicadores.totalConvites, 'No período selecionado'],
            ['Ações no sistema', indicadores.totalInteracoes, 'Interações registradas']
        ];
        document.querySelector('#cartoesIndicadores').innerHTML = cartoes.map(([rotulo, total, detalhe], indice) => `
            <article class="indicador-cartao indicador-admin-${indice % 4}"><span>${rotulo}</span><strong>${numero(total)}</strong><small>${detalhe}</small></article>
        `).join('');
        document.querySelector('#resumoPeriodoIndicadores').textContent = `Resumo de ${Utilitarios.formatarData(`${inicio}T12:00:00`, { day: '2-digit', month: 'long', year: 'numeric' })} até ${Utilitarios.formatarData(`${fim}T12:00:00`, { day: '2-digit', month: 'long', year: 'numeric' })}.`;

        const dias = indicadores.compromissosPorDia || [];
        const maximo = Math.max(1, ...dias.map(dia => dia.total));
        document.querySelector('#graficoCompromissos').innerHTML = dias.length
            ? dias.map(dia => `<div class="barra-dia-admin" title="${numero(dia.total)} compromisso(s)"><span class="valor-barra-admin">${numero(dia.total)}</span><div class="trilho-barra-admin"><i style="height:${Math.max(5, Math.round(dia.total / maximo * 100))}%"></i></div><span class="rotulo-barra-admin">${Utilitarios.formatarData(`${dia.data}T12:00:00`, { day: '2-digit', month: 'short' })}</span></div>`).join('')
            : '<div class="estado-vazio">Nenhum compromisso criado neste período.</div>';

        const elemento = document.querySelector('#listaInteracoes');
        if (indicadores.interacoes.length === 0) {
            elemento.innerHTML = '<div class="estado-vazio">Nenhuma interação registrada no período.</div>';
        } else {
            const total = indicadores.totalInteracoes || 0;
            elemento.innerHTML = indicadores.interacoes.map(interacao => `
                <div class="linha-interacao-admin"><div><strong>${Utilitarios.escapar(interacao.tipo.replaceAll('_', ' '))}</strong><span>${total ? Math.round(interacao.total / total * 100) : 0}% das ações</span></div><strong>${numero(interacao.total)}</strong></div>
            `).join('');
        }

        const ranking = indicadores.rankingUsuarios || [];
        document.querySelector('#rankingUsuarios').innerHTML = ranking.length
            ? ranking.map((usuario, indice) => `
                <article class="item-ranking-admin">
                    <div class="posicao-ranking-admin posicao-ranking-${Math.min(indice + 1, 4)}">${indice + 1}</div>
                    <div class="identidade-ranking-admin"><strong>${Utilitarios.escapar(usuario.nome)}</strong><span>${Utilitarios.escapar(usuario.email)}</span></div>
                    <div class="metrica-ranking-admin"><strong>${numero(usuario.total_interacoes)}</strong><span>Ações</span></div>
                    <div class="metrica-ranking-admin"><strong>${numero(usuario.total_compromissos)}</strong><span>Compromissos</span></div>
                    <div class="metrica-ranking-admin"><strong>${numero(usuario.total_convites)}</strong><span>Convites</span></div>
                    <div class="ultima-atividade-ranking-admin">${usuario.ultima_atividade ? `Ativo em ${Utilitarios.formatarData(usuario.ultima_atividade, { day: '2-digit', month: 'short' })} · ${Utilitarios.formatarHora(usuario.ultima_atividade)}` : 'Sem atividade no período'}</div>
                </article>
            `).join('')
            : '<div class="estado-vazio">Ainda não há usuários cadastrados para ranquear.</div>';
    }
    rotuloStatus(status) {
        const rotulos = {
            PENDENTE: 'Aguardando resposta',
            PENDENTE_ENVIO_SIMULADO: 'Aguardando resposta',
            ACEITO: 'Aceito; reservado na agenda',
            RECUSADO: 'Recusado',
            RESERVADO_NA_AGENDA: 'Aceito; reservado na agenda',
            CONFLITO_AGENDA: 'Aguardando resposta'
        };
        return rotulos[status] || status.replaceAll('_', ' ');
    }

    classeStatus(status) {
        if (status === 'RECUSADO') return 'falha';
        if (['PENDENTE', 'PENDENTE_ENVIO_SIMULADO', 'CONFLITO_AGENDA'].includes(status)) return 'pendente';
        return 'sucesso';
    }
}
