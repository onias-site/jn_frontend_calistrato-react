import { evolutionSeries, firstOfLastMonths, monthsBetween, parseYearMonths, peakMonth, percentLabel, pieSlices, pieTotal, requirementsLabel, totalOfTheMonths } from './skillStatisticsData';

describe('skillStatisticsData', () => {
    it('expressa o total da pizza como exigências das vagas', () => {
        expect(requirementsLabel(520, 91)).toBe('520 exigências das 91 vagas');
        expect(requirementsLabel(1, 1)).toBe('1 exigência da vaga');
    });

    it('soma as fatias para formar o total da pizza', () => {
        expect(pieTotal([10, 20, 5])).toBe(35);
    });

    it('escreve a porcentagem com uma casa decimal e vírgula', () => {
        expect(percentLabel(1, 3)).toBe('33,3%');
        expect(percentLabel(1, 1)).toBe('100,0%');
    });

    it('inclui a fatia "Outras" no total, sem perder nenhuma skill', () => {
        const skills = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((total) => ({ skill: `S${total}`, total }));

        const { labels, values } = pieSlices(skills);

        expect(labels[labels.length - 1]).toBe('Outras');
        expect(pieTotal(values)).toBe(45);
    });
});

describe('date range of the line charts', () => {
    const months = ['202501', '202506', '202601', '202610'].map((yearMonth) => ({ yearMonth, total: 1 }));

    it('counts the current month among the last months, crossing the year', () => {
        expect(firstOfLastMonths(6, new Date(2026, 10, 15))).toBe('202606');
        expect(firstOfLastMonths(12, new Date(2026, 1, 1))).toBe('202503');
    });

    it('keeps the months between the ends, both included', () => {
        expect(monthsBetween(months, '202506', '202601').map((month) => month.yearMonth)).toEqual(['202506', '202601']);
        expect(monthsBetween(months, '202611', '202612')).toEqual([]);
    });
});

describe('evolucao das habilidades em todas as regioes', () => {
    it('le os meses com ano e mes e os poe em ordem', () => {
        const texts = ['{"year":2026,"month":11,"total":5}', '{"year":2025,"month":2,"total":3}', 'ilegivel'];
        expect(parseYearMonths(texts)).toEqual([
            { yearMonth: '202502', total: 3 },
            { yearMonth: '202611', total: 5 },
        ]);
    });

    it('preenche com zero os meses sem vagas e alinha as linhas das habilidades', () => {
        const skills = [
            {
                skill: 'JAVA',
                months: [
                    { yearMonth: '202511', total: 2 },
                    { yearMonth: '202602', total: 4 },
                ],
            },
            { skill: 'PHP123', months: [{ yearMonth: '202512', total: 1 }] },
        ];
        expect(evolutionSeries(skills)).toEqual({
            categories: ['202511', '202512', '202601', '202602'],
            series: [
                { name: 'JAVA', data: [2, 0, 0, 4] },
                { name: 'PHP', data: [0, 1, 0, 0] },
            ],
        });
    });

    it('recorta o periodo pedido', () => {
        const skills = [
            {
                skill: 'JAVA',
                months: [
                    { yearMonth: '202511', total: 2 },
                    { yearMonth: '202602', total: 4 },
                ],
            },
        ];
        expect(evolutionSeries(skills, '202601', '202612').categories).toEqual(['202601', '202602']);
    });

    it('sem habilidade escolhida nao ha linhas', () => {
        expect(evolutionSeries([])).toEqual({ categories: [], series: [] });
    });

    it('soma os meses e acha o pico', () => {
        const months = [
            { yearMonth: '202511', total: 2 },
            { yearMonth: '202512', total: 4 },
            { yearMonth: '202601', total: 4 },
        ];
        expect(totalOfTheMonths(months)).toBe(10);
        expect(peakMonth(months)).toEqual({ yearMonth: '202601', total: 4 });
        expect(peakMonth([])).toBeUndefined();
    });
});
