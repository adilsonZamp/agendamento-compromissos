import { randomUUID } from 'node:crypto';
import { Categoria } from '../../dominio/entidades/Categoria.js';

export class CategoriaService {
    constructor(categoriaRepositorio) {
        this.categoriaRepositorio = categoriaRepositorio;
    }

    listar(usuario) {
        return this.categoriaRepositorio.listarPorUsuario(usuario.id);
    }

    criar(usuario, dados) {
        Categoria.validarNome(dados.nome);
        const cor = /^#[0-9a-fA-F]{6}$/.test(dados.cor || '') ? dados.cor : '#64748b';
        return this.categoriaRepositorio.criar(usuario.id, dados.nome, cor, dados.descricao || null);
    }
}
