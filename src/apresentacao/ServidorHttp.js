import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const tiposMime = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.ico': 'image/x-icon'
};

export class ServidorHttp {
    constructor(roteador, diretorioPublico) {
        this.roteador = roteador;
        this.diretorioPublico = diretorioPublico;
        this.servidor = http.createServer((requisicao, resposta) => this.tratar(requisicao, resposta));
    }

    async tratar(requisicao, resposta) {
        const url = new URL(requisicao.url, `http://${requisicao.headers.host || 'localhost'}`);
        if (url.pathname.startsWith('/api/')) {
            await this.roteador.tratar(requisicao, resposta);
            return;
        }

        if (requisicao.method !== 'GET' && requisicao.method !== 'HEAD') {
            resposta.writeHead(405);
            resposta.end();
            return;
        }

        const caminhoSolicitado = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
        const caminhoArquivo = path.resolve(this.diretorioPublico, `.${caminhoSolicitado}`);
        const caminhoBase = path.resolve(this.diretorioPublico);

        if (!caminhoArquivo.startsWith(`${caminhoBase}${path.sep}`) && caminhoArquivo !== caminhoBase) {
            resposta.writeHead(403);
            resposta.end('Acesso negado.');
            return;
        }

        try {
            const conteudo = await fs.promises.readFile(caminhoArquivo);
            const tipo = tiposMime[path.extname(caminhoArquivo)] || 'application/octet-stream';
            resposta.writeHead(200, {
                'Content-Type': tipo,
                'Cache-Control': 'no-cache',
                'X-Content-Type-Options': 'nosniff'
            });
            resposta.end(requisicao.method === 'HEAD' ? undefined : conteudo);
        } catch {
            resposta.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
            resposta.end('Arquivo não encontrado.');
        }
    }

    iniciar(porta) {
        this.servidor.listen(porta, () => {
            console.log(`Sistema de Agendamento disponível em http://localhost:${porta}`);
        });
    }
}
