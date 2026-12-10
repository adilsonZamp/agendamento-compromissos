export function responderJSON(resposta, status, dados, cabecalhos = {}) {
    resposta.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        ...cabecalhos
    });
    resposta.end(JSON.stringify(dados));
}

export function lerCookie(cabecalho, nome) {
    const cookies = (cabecalho || '').split(';');
    const encontrado = cookies.find(item => item.trim().startsWith(`${nome}=`));
    return encontrado ? decodeURIComponent(encontrado.trim().slice(nome.length + 1)) : null;
}
