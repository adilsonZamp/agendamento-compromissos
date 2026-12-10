import { createHash, randomBytes } from 'node:crypto';

export class SessaoRepositorio {
    constructor(conexao) {
        this.conexao = conexao;
    }

    criar(usuarioId) {
        const token = randomBytes(32).toString('hex');
        const tokenHash = this.gerarHash(token);
        const agora = new Date();
        const expiraEm = new Date(agora.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();

        this.conexao.prepare(`
            INSERT INTO sessao (token_hash, usuario_id, expira_em, criada_em)
            VALUES (?, ?, ?, ?)
        `).run(tokenHash, usuarioId, expiraEm, agora.toISOString());

        return token;
    }

    buscarUsuario(token) {
        if (!token) return null;

        const sessao = this.conexao.prepare(`
            SELECT usuario_id FROM sessao
            WHERE token_hash = ? AND expira_em > ?
        `).get(this.gerarHash(token), new Date().toISOString());

        if (!sessao) return null;
        return sessao.usuario_id;
    }

    excluir(token) {
        if (!token) return;
        this.conexao.prepare('DELETE FROM sessao WHERE token_hash = ?').run(this.gerarHash(token));
    }

    limparExpiradas() {
        this.conexao.prepare('DELETE FROM sessao WHERE expira_em <= ?').run(new Date().toISOString());
    }

    gerarHash(token) {
        return createHash('sha256').update(token).digest('hex');
    }
}
