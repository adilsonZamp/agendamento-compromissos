export class Api {
    static async requisitar(caminho, opcoes = {}) {
        const resposta = await fetch(caminho, {
            credentials: 'same-origin',
            ...opcoes,
            headers: {
                'Content-Type': 'application/json',
                ...(opcoes.headers || {})
            }
        });

        const dados = resposta.status === 204 ? {} : await resposta.json();
        if (!resposta.ok) {
            throw new Error(dados.erro || 'Não foi possível concluir a operação.');
        }
        return dados;
    }

    static consultar(caminho) {
        return this.requisitar(caminho);
    }

    static enviar(caminho, dados) {
        return this.requisitar(caminho, { method: 'POST', body: JSON.stringify(dados) });
    }

    static atualizar(caminho, dados) {
        return this.requisitar(caminho, { method: 'PATCH', body: JSON.stringify(dados) });
    }
}
