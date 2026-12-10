import { DataHorario } from '../../dominio/servicos/DataHorario.js';
import { ErroAplicacao } from '../../dominio/erros/ErroAplicacao.js';

export class DisponibilidadeService {
    constructor(agendaRepositorio) {
        this.agendaRepositorio = agendaRepositorio;
    }

    consultar(usuarioId, data, duracaoMinutos = 60, ignorarId = null) {
        const duracao = Number(duracaoMinutos);
        if (![30, 60, 90, 120].includes(duracao)) {
            throw new ErroAplicacao('A duração deve ser de 30, 60, 90 ou 120 minutos.');
        }

        const inicioDia = DataHorario.criarIso(data, '08:00');
        const fimDia = DataHorario.criarIso(data, '20:00');
        const ocupados = this.agendaRepositorio.listarOcupados(usuarioId, inicioDia, fimDia, ignorarId);
        const horariosLivres = [];

        for (let inicio = new Date(inicioDia); ; inicio = new Date(inicio.getTime() + 30 * 60_000)) {
            const fim = new Date(inicio.getTime() + duracao * 60_000);
            if (fim > new Date(fimDia)) break;

            const inicioIso = inicio.toISOString();
            const fimIso = fim.toISOString();
            const ocupado = ocupados.some(compromisso =>
                compromisso.data_hora_inicio < fimIso && compromisso.data_hora_fim > inicioIso
            );

            if (!ocupado && inicio > new Date()) {
                horariosLivres.push({
                    inicio: inicioIso,
                    fim: fimIso,
                    horario: DataHorario.formatarHora(inicioIso)
                });
            }
        }

        return horariosLivres;
    }
}
