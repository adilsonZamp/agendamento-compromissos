import { configuracao } from '../../configuracao/Configuracao.js';
import { ErroAplicacao } from '../erros/ErroAplicacao.js';

export class DataHorario {
    static criarIso(data, hora) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(data || '') || !/^\d{2}:\d{2}$/.test(hora || '')) {
            throw new ErroAplicacao('Informe uma data e um horário válidos.');
        }

        // O MVP opera em America/Sao_Paulo (UTC-03:00), sem horário de verão.
        const dataHora = new Date(`${data}T${hora}:00-03:00`);
        if (Number.isNaN(dataHora.getTime())) {
            throw new ErroAplicacao('A data e o horário informados são inválidos.');
        }

        const partes = new Intl.DateTimeFormat('en-CA', {
            timeZone: configuracao.fusoHorario,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            hourCycle: 'h23'
        }).formatToParts(dataHora);
        const valores = Object.fromEntries(partes.map(parte => [parte.type, parte.value]));
        const dataValidada = `${valores.year}-${valores.month}-${valores.day}`;
        const horaValidada = `${valores.hour}:${valores.minute}`;

        if (dataValidada !== data || horaValidada !== hora) {
            throw new ErroAplicacao('A data e o horário informados são inválidos.');
        }

        return dataHora.toISOString();
    }

    static inicioDoDia(data) {
        return this.criarIso(data, '00:00');
    }

    static fimDoDia(data) {
        const inicio = new Date(this.criarIso(data, '00:00'));
        return new Date(inicio.getTime() + 24 * 60 * 60_000).toISOString();
    }

    static somarMinutos(dataIso, minutos) {
        return new Date(new Date(dataIso).getTime() + minutos * 60_000).toISOString();
    }

    static formatarHora(dataIso) {
        return new Intl.DateTimeFormat('pt-BR', {
            timeZone: configuracao.fusoHorario,
            hour: '2-digit',
            minute: '2-digit'
        }).format(new Date(dataIso));
    }
}
