import { BancoDados } from './configuracao/BancoDados.js';
import { configuracao } from './configuracao/Configuracao.js';
import { UsuarioRepositorio } from './infraestrutura/repositorios/UsuarioRepositorio.js';
import { SessaoRepositorio } from './infraestrutura/repositorios/SessaoRepositorio.js';
import { CategoriaRepositorio } from './infraestrutura/repositorios/CategoriaRepositorio.js';
import { CompromissoRepositorio } from './infraestrutura/repositorios/CompromissoRepositorio.js';
import { AgendaRepositorio } from './infraestrutura/repositorios/AgendaRepositorio.js';
import { ConviteRepositorio } from './infraestrutura/repositorios/ConviteRepositorio.js';
import { NotificacaoRepositorio } from './infraestrutura/repositorios/NotificacaoRepositorio.js';
import { InteracaoRepositorio } from './infraestrutura/repositorios/InteracaoRepositorio.js';
import { AutenticacaoService } from './aplicacao/servicos/AutenticacaoService.js';
import { DisponibilidadeService } from './aplicacao/servicos/DisponibilidadeService.js';
import { ConviteService } from './aplicacao/servicos/ConviteService.js';
import { CompromissoService } from './aplicacao/servicos/CompromissoService.js';
import { CategoriaService } from './aplicacao/servicos/CategoriaService.js';
import { IndicadorService } from './aplicacao/servicos/IndicadorService.js';
import { FabricaNotificadores } from './infraestrutura/notificacoes/FabricaNotificadores.js';
import { PublicadorEventos } from './infraestrutura/eventos/PublicadorEventos.js';
import { OuvinteAgendamento } from './infraestrutura/eventos/OuvinteAgendamento.js';
import { InicializadorSistema } from './infraestrutura/InicializadorSistema.js';
import { AutenticacaoMiddleware } from './apresentacao/middlewares/AutenticacaoMiddleware.js';
import { AutenticacaoController } from './apresentacao/controladores/AutenticacaoController.js';
import { CompromissoController } from './apresentacao/controladores/CompromissoController.js';
import { CategoriaController } from './apresentacao/controladores/CategoriaController.js';
import { ConviteController } from './apresentacao/controladores/ConviteController.js';
import { IndicadorController } from './apresentacao/controladores/IndicadorController.js';
import { Roteador } from './apresentacao/Roteador.js';
import { ServidorHttp } from './apresentacao/ServidorHttp.js';

const bancoDados = new BancoDados();
const conexao = bancoDados.conexao;

const usuarioRepositorio = new UsuarioRepositorio(conexao);
const sessaoRepositorio = new SessaoRepositorio(conexao);
const categoriaRepositorio = new CategoriaRepositorio(conexao);
const compromissoRepositorio = new CompromissoRepositorio(conexao);
const agendaRepositorio = new AgendaRepositorio(conexao);
const conviteRepositorio = new ConviteRepositorio(conexao);
const notificacaoRepositorio = new NotificacaoRepositorio(conexao);
const interacaoRepositorio = new InteracaoRepositorio(conexao);

new InicializadorSistema(usuarioRepositorio, categoriaRepositorio).executar();
sessaoRepositorio.limparExpiradas();

const publicadorEventos = new PublicadorEventos();
const fabricaNotificadores = new FabricaNotificadores(notificacaoRepositorio);
const ouvinteAgendamento = new OuvinteAgendamento(agendaRepositorio, fabricaNotificadores);

for (const tipo of ['COMPROMISSO_CRIADO', 'COMPROMISSO_REAGENDADO', 'COMPROMISSO_CANCELADO']) {
    publicadorEventos.inscrever(tipo, evento => ouvinteAgendamento.executar(evento));
}

const autenticacaoService = new AutenticacaoService(
    usuarioRepositorio,
    sessaoRepositorio,
    categoriaRepositorio,
    interacaoRepositorio
);
const disponibilidadeService = new DisponibilidadeService(agendaRepositorio);
const conviteService = new ConviteService(usuarioRepositorio, compromissoRepositorio, conviteRepositorio);
const compromissoService = new CompromissoService(
    compromissoRepositorio,
    agendaRepositorio,
    categoriaRepositorio,
    conviteService,
    interacaoRepositorio,
    publicadorEventos
);
const categoriaService = new CategoriaService(categoriaRepositorio);
const indicadorService = new IndicadorService(conexao, usuarioRepositorio, interacaoRepositorio);

const controladores = {
    autenticacao: new AutenticacaoController(autenticacaoService, sessaoRepositorio),
    compromisso: new CompromissoController(compromissoService, disponibilidadeService),
    categoria: new CategoriaController(categoriaService),
    convite: new ConviteController(conviteRepositorio, notificacaoRepositorio, conviteService),
    indicador: new IndicadorController(indicadorService)
};

const autenticacaoMiddleware = new AutenticacaoMiddleware(sessaoRepositorio, usuarioRepositorio);
const roteador = new Roteador(controladores, autenticacaoMiddleware);
const servidor = new ServidorHttp(roteador, configuracao.diretorioPublico);

servidor.iniciar(configuracao.porta);

function encerrar() {
    bancoDados.fechar();
    process.exit(0);
}

process.on('SIGINT', encerrar);
process.on('SIGTERM', encerrar);
