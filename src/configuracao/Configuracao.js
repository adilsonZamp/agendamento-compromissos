import path from 'node:path';
import { fileURLToPath } from 'node:url';

const diretorioRaiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export const configuracao = {
    porta: Number(process.env.PORT || 3000),
    caminhoBanco: process.env.DATABASE_PATH || path.join(diretorioRaiz, 'dados', 'agendamentos.sqlite'),
    diretorioPublico: path.join(diretorioRaiz, 'public'),
    fusoHorario: 'America/Sao_Paulo',
    emailAdministrador: (process.env.ADMIN_EMAIL || 'admin@demo.local').toLowerCase(),
    senhaAdministrador: process.env.ADMIN_PASSWORD || 'Admin123!',
    simularFalhaNotificacao: process.env.SIMULAR_FALHA_EMAIL === 'true'
};
