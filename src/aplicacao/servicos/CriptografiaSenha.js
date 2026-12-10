import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export class CriptografiaSenha {
    static gerarHash(senha) {
        const sal = randomBytes(16).toString('hex');
        const hash = scryptSync(senha, sal, 64).toString('hex');
        return `${sal}:${hash}`;
    }

    static conferir(senha, senhaHash) {
        if (!senhaHash || !senhaHash.includes(':')) return false;
        const [sal, hashSalvo] = senhaHash.split(':');
        const hashInformado = scryptSync(senha, sal, 64);
        const hashOriginal = Buffer.from(hashSalvo, 'hex');

        return hashOriginal.length === hashInformado.length
            && timingSafeEqual(hashOriginal, hashInformado);
    }
}
