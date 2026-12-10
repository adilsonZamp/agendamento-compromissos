import { Api } from './Api.js';

export class AutenticacaoUI {
    constructor(aoAutenticar) {
        this.aoAutenticar = aoAutenticar;
        this.cadastroAtivo = false;
        this.formulario = document.querySelector('#formAutenticacao');
        this.campoNome = document.querySelector('#campoNome');
        this.botao = document.querySelector('#botaoAutenticar');
        this.mensagem = document.querySelector('#erroAutenticacao');

        document.querySelector('#abaEntrar').addEventListener('click', () => this.alterarModo(false));
        document.querySelector('#abaCadastro').addEventListener('click', () => this.alterarModo(true));
        this.formulario.addEventListener('submit', evento => this.autenticar(evento));
    }

    alterarModo(ativarCadastro) {
        this.cadastroAtivo = ativarCadastro;
        this.campoNome.classList.toggle('oculto', !ativarCadastro);
        document.querySelector('#abaEntrar').classList.toggle('ativa', !ativarCadastro);
        document.querySelector('#abaCadastro').classList.toggle('ativa', ativarCadastro);
        document.querySelector('#nome').required = ativarCadastro;
        this.botao.textContent = ativarCadastro ? 'Criar minha conta' : 'Entrar';
        this.mensagem.textContent = '';
    }

    async autenticar(evento) {
        evento.preventDefault();
        this.mensagem.textContent = '';
        this.botao.disabled = true;
        this.botao.textContent = 'Aguarde...';

        const dados = {
            nome: document.querySelector('#nome').value,
            email: document.querySelector('#email').value,
            senha: document.querySelector('#senha').value
        };

        try {
            const rota = this.cadastroAtivo ? '/api/auth/cadastro' : '/api/auth/entrar';
            const resposta = await Api.enviar(rota, dados);
            this.formulario.reset();
            await this.aoAutenticar(resposta.usuario);
        } catch (erro) {
            this.mensagem.textContent = erro.message;
        } finally {
            this.botao.disabled = false;
            this.botao.textContent = this.cadastroAtivo ? 'Criar minha conta' : 'Entrar';
        }
    }
}
