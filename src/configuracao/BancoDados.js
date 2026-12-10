import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { configuracao } from './Configuracao.js';

export class BancoDados {
    constructor(caminho = configuracao.caminhoBanco) {
        fs.mkdirSync(path.dirname(caminho), { recursive: true });
        this.conexao = new DatabaseSync(caminho);
        this.conexao.exec('PRAGMA foreign_keys = ON;');
        this.conexao.exec('PRAGMA journal_mode = WAL;');
        this.criarTabelas();
    }

    criarTabelas() {
        this.conexao.exec(`
            CREATE TABLE IF NOT EXISTS usuario (
                id TEXT PRIMARY KEY,
                nome TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE COLLATE NOCASE,
                senha_hash TEXT NOT NULL,
                perfil TEXT NOT NULL DEFAULT 'USUARIO' CHECK (perfil IN ('USUARIO', 'ADMIN')),
                ativo INTEGER NOT NULL DEFAULT 1,
                data_cadastro TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS sessao (
                token_hash TEXT PRIMARY KEY,
                usuario_id TEXT NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
                expira_em TEXT NOT NULL,
                criada_em TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS categoria (
                id TEXT PRIMARY KEY,
                usuario_id TEXT NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
                nome TEXT NOT NULL,
                cor TEXT NOT NULL DEFAULT '#64748b',
                descricao TEXT,
                UNIQUE(usuario_id, nome)
            );

            CREATE TABLE IF NOT EXISTS compromisso (
                id TEXT PRIMARY KEY,
                usuario_id TEXT NOT NULL REFERENCES usuario(id),
                categoria_id TEXT REFERENCES categoria(id),
                titulo TEXT NOT NULL,
                descricao TEXT,
                data_hora_inicio TEXT NOT NULL,
                data_hora_fim TEXT NOT NULL,
                local TEXT,
                status TEXT NOT NULL DEFAULT 'CONFIRMADO'
                    CHECK (status IN ('CONFIRMADO', 'CANCELADO')),
                data_criacao TEXT NOT NULL,
                data_atualizacao TEXT NOT NULL,
                data_cancelamento TEXT,
                motivo_cancelamento TEXT
            );

            CREATE TABLE IF NOT EXISTS participacao (
                id TEXT PRIMARY KEY,
                usuario_id TEXT NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
                compromisso_id TEXT NOT NULL REFERENCES compromisso(id) ON DELETE CASCADE,
                status TEXT NOT NULL DEFAULT 'PENDENTE',
                data_resposta TEXT,
                UNIQUE(usuario_id, compromisso_id)
            );

            CREATE TABLE IF NOT EXISTS convite (
                id TEXT PRIMARY KEY,
                compromisso_id TEXT NOT NULL REFERENCES compromisso(id) ON DELETE CASCADE,
                email_convidado TEXT NOT NULL COLLATE NOCASE,
                mensagem TEXT,
                status TEXT NOT NULL,
                data_envio TEXT NOT NULL,
                data_resposta TEXT,
                motivo_recusa TEXT,
                UNIQUE(compromisso_id, email_convidado)
            );

            CREATE TABLE IF NOT EXISTS notificacao (
                id TEXT PRIMARY KEY,
                usuario_id TEXT REFERENCES usuario(id) ON DELETE SET NULL,
                compromisso_id TEXT REFERENCES compromisso(id) ON DELETE SET NULL,
                tipo TEXT NOT NULL,
                destinatario TEXT NOT NULL,
                canal TEXT NOT NULL,
                resultado TEXT NOT NULL,
                mensagem TEXT,
                data_criacao TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS interacao (
                id TEXT PRIMARY KEY,
                usuario_id TEXT REFERENCES usuario(id) ON DELETE SET NULL,
                tipo TEXT NOT NULL,
                detalhes TEXT,
                data_criacao TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS historico_compromisso (
                id TEXT PRIMARY KEY,
                compromisso_id TEXT NOT NULL REFERENCES compromisso(id) ON DELETE CASCADE,
                usuario_id TEXT NOT NULL REFERENCES usuario(id),
                inicio_anterior TEXT NOT NULL,
                fim_anterior TEXT NOT NULL,
                inicio_novo TEXT NOT NULL,
                fim_novo TEXT NOT NULL,
                data_alteracao TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_compromisso_usuario_inicio
                ON compromisso(usuario_id, data_hora_inicio);
            CREATE INDEX IF NOT EXISTS idx_participacao_usuario
                ON participacao(usuario_id, compromisso_id);
            CREATE INDEX IF NOT EXISTS idx_interacao_data
                ON interacao(data_criacao);
            CREATE INDEX IF NOT EXISTS idx_notificacao_usuario
                ON notificacao(usuario_id, data_criacao);
        `);

        const colunasConvite = new Set(this.conexao.prepare('PRAGMA table_info(convite)').all().map(coluna => coluna.name));
        if (!colunasConvite.has('data_resposta')) this.conexao.exec('ALTER TABLE convite ADD COLUMN data_resposta TEXT');
        if (!colunasConvite.has('motivo_recusa')) this.conexao.exec('ALTER TABLE convite ADD COLUMN motivo_recusa TEXT');
        this.conexao.exec(`
            UPDATE participacao
            SET status = 'ACEITO'
            WHERE status = 'PENDENTE' AND EXISTS (
                SELECT 1 FROM convite v
                JOIN usuario u ON lower(u.email) = lower(v.email_convidado)
                WHERE v.compromisso_id = participacao.compromisso_id
                    AND u.id = participacao.usuario_id
                    AND v.status = 'RESERVADO_NA_AGENDA'
            );
            UPDATE convite SET status = 'ACEITO', data_resposta = data_envio
                WHERE status = 'RESERVADO_NA_AGENDA';
            UPDATE convite SET status = 'PENDENTE'
                WHERE status IN ('PENDENTE_ENVIO_SIMULADO', 'CONFLITO_AGENDA');
        `);
    }

    fechar() {
        this.conexao.close();
    }
}
