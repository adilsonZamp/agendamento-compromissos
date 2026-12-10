export class PublicadorEventos {
    constructor() {
        this.ouvintes = new Map();
    }

    inscrever(tipo, ouvinte) {
        const lista = this.ouvintes.get(tipo) || [];
        lista.push(ouvinte);
        this.ouvintes.set(tipo, lista);
    }

    publicar(evento) {
        const lista = this.ouvintes.get(evento.tipo) || [];
        for (const ouvinte of lista) {
            ouvinte(evento);
        }
    }
}
