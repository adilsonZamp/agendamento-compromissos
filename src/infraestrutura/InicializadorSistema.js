import { randomUUID } from 'node:crypto';
import { configuracao } from '../configuracao/Configuracao.js';
import { CriptografiaSenha } from '../aplicacao/servicos/CriptografiaSenha.js';

export class InicializadorSistema {
    constructor(usuarioRepositorio, categoriaRepositorio) {
        this.usuarioRepositorio = usuarioRepositorio;
        this.categoriaRepositorio = categoriaRepositorio;
    }

    executar() {
        let administrador = this.usuarioRepositorio.buscarPorEmail(configuracao.emailAdministrador);

        if (!administrador) {
            administrador = this.usuarioRepositorio.criar({
                nome: 'Administrador da demonstração',
                email: configuracao.emailAdministrador,
                senhaHash: CriptografiaSenha.gerarHash(configuracao.senhaAdministrador),
                perfil: 'ADMIN'
            });
            this.categoriaRepositorio.criarPadrao(administrador.id);
        }
    }
}
