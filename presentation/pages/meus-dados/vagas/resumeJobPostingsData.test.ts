import { newestPostsFirst, publishedAtLabel, tabOf, weekLabel } from './resumeJobPostingsData';

describe('aba Vagas publicadas de Minhas vagas', () => {
    it('escolhe a aba pelo parâmetro do endereço, com as vagas compatíveis por padrão', () => {
        expect(tabOf('posts')).toBe('posts');
        expect(tabOf('positions')).toBe('positions');
        expect(tabOf(null)).toBe('positions');
        expect(tabOf('outra')).toBe('positions');
    });

    it('mostra as publicadas por último primeiro', () => {
        const older = { description: 'a', timestamp: 1, id: '1' };
        const newer = { description: 'b', timestamp: 2, id: '2' };
        expect(newestPostsFirst([older, newer]).map((jobPosting) => jobPosting.id)).toEqual(['2', '1']);
    });

    it('escreve o momento da publicação com dia, mês, ano e hora', () => {
        const timestamp = new Date(2026, 11, 1, 9, 5).getTime();
        expect(publishedAtLabel(timestamp)).toBe('01/12/2026 às 09:05');
    });

    it('dá a semana de domingo a sábado, também na virada do ano', () => {
        expect(weekLabel(new Date(2026, 11, 1))).toBe('29/11 a 05/12');
        expect(weekLabel(new Date(2026, 10, 29))).toBe('29/11 a 05/12');
        expect(weekLabel(new Date(2026, 11, 31))).toBe('27/12 a 02/01');
    });
});
