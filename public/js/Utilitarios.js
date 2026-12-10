export class Utilitarios {
    static dataLocal(data = new Date()) {
        const ano = data.getFullYear();
        const mes = String(data.getMonth() + 1).padStart(2, '0');
        const dia = String(data.getDate()).padStart(2, '0');
        return `${ano}-${mes}-${dia}`;
    }

    static dataHoraLocal(dataIso) {
        const data = new Date(dataIso);
        return {
            data: this.dataLocal(data),
            hora: `${String(data.getHours()).padStart(2, '0')}:${String(data.getMinutes()).padStart(2, '0')}`
        };
    }

    static formatarData(dataIso, opcoes = { day: '2-digit', month: 'short' }) {
        return new Intl.DateTimeFormat('pt-BR', opcoes).format(new Date(dataIso));
    }

    static formatarHora(dataIso) {
        return new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(new Date(dataIso));
    }

    static escapar(texto = '') {
        return String(texto).replace(/[&<>"']/g, caractere => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
        })[caractere]);
    }

    static criarElemento(html) {
        const modelo = document.createElement('template');
        modelo.innerHTML = html.trim();
        return modelo.content.firstElementChild;
    }
}
