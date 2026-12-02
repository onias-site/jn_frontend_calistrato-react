import { jobPostingTextPieces } from './jobPostingTextLinks';

const links = (description: string) => jobPostingTextPieces(description).filter((piece) => piece.type != 'text');

describe('contatos do texto das vagas publicadas', () => {
    it('mantém o texto sem contato como um pedaço só', () => {
        expect(jobPostingTextPieces('Vaga de Java sênior\nRemoto')).toEqual([{ type: 'text', text: 'Vaga de Java sênior\nRemoto' }]);
    });

    it('não perde nenhum caractere do texto', () => {
        const description = 'Envie para rh@empresa.com.br, ou (11) 98765-4321. Veja https://empresa.com/vagas.';
        const rebuilt = jobPostingTextPieces(description)
            .map((piece) => piece.text)
            .join('');
        expect(rebuilt).toBe(description);
    });

    it('liga os endereços da web, sem a pontuação que fecha a frase', () => {
        expect(links('Inscreva-se em https://empresa.com/vagas?id=1. Ou www.empresa.com.br)')).toEqual([
            { type: 'url', text: 'https://empresa.com/vagas?id=1', href: 'https://empresa.com/vagas?id=1' },
            { type: 'url', text: 'www.empresa.com.br', href: 'https://www.empresa.com.br' },
        ]);
    });

    it('liga os e-mails', () => {
        expect(links('Currículo para vagas.ti@empresa.com.br')).toEqual([{ type: 'email', text: 'vagas.ti@empresa.com.br', href: 'mailto:vagas.ti@empresa.com.br' }]);
    });

    it('leva os celulares ao WhatsApp, em qualquer formato', () => {
        const hrefs = ['(11) 98765-4321', '11 98765 4321', '11987654321', '+55 11 98765-4321', '5511987654321', '11 9 8765-4321'].map((phone) => links(`Whats: ${phone}`)[0]);
        hrefs.forEach((piece) => expect(piece).toMatchObject({ type: 'whatsapp', href: 'https://wa.me/5511987654321' }));
    });

    it('liga o telefone fixo para ligação', () => {
        expect(links('Fone (21) 3456-7890')).toEqual([{ type: 'phone', text: '(21) 3456-7890', href: 'tel:+552134567890' }]);
    });

    it('não confunde com telefone valores, datas e o link do WhatsApp', () => {
        expect(links('Salário R$ 5.000,00, início 01/12/2026, CNPJ 12.345.678/0001-90')).toEqual([]);
        expect(links('https://wa.me/5511987654321')).toEqual([{ type: 'url', text: 'https://wa.me/5511987654321', href: 'https://wa.me/5511987654321' }]);
    });
});
