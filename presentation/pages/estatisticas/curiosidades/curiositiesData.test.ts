import { MAX_SLICES, OTHERS, newUsersSeries, pies, slicesOf, totalLabel } from './curiositiesData';

describe('curiositiesData', () => {
    it('ordena as fatias da maior para a menor e usa os rótulos', () => {
        const situation = pies.find((pie) => pie.id == 'resumeSituation');
        expect(slicesOf({ inactive: 2, active: 51 }, situation?.labels)).toEqual([
            { key: 'active', label: 'Ativo', total: 51 },
            { key: 'inactive', label: 'Inativo', total: 2 },
        ]);
    });

    it('usa os rótulos do combo dos chamados', () => {
        const tickets = pies.find((pie) => pie.id == 'contactUsTypes');
        expect(slicesOf({ reportBug: 1 }, tickets?.labels)[0].label).toBe('Bug');
        // 2026-11-17: os chamados do vis, com os textos do combo da tela de chamados, e uma fatia por opção, sem "Outras"
        const counts = { reportBug: 1, makeCompliment: 1, makeCriticism: 1, makeSuggestion: 1, makeComment: 1, clarifyDoubts: 1, hierarchyAdd: 1, hierarchyRemove: 1, skillSuggestion: 1, invalidLinkedin: 1 };
        const slices = slicesOf(counts, tickets?.labels, tickets?.excluded, tickets?.maxSlices);
        expect(slices).toHaveLength(10);
        expect(slices.map((slice) => slice.label)).toEqual(
            expect.arrayContaining(['Associação de hierarquia', 'Dissociação de hierarquia', 'Sugestão de habilidade', 'LinkedIn inválido']),
        );
    });

    it('junta o que passa do limite em Outras', () => {
        const counts = Object.fromEntries(Array.from({ length: 12 }, (_, index) => [`skill${index}`, 20 - index]));
        const slices = slicesOf(counts);
        expect(slices).toHaveLength(MAX_SLICES);
        expect(slices[MAX_SLICES - 1]).toEqual({ key: OTHERS, label: OTHERS, total: 13 + 12 + 11 + 10 + 9 });
    });

    it('ignora as chaves zeradas e mostra a chave sem rótulo como veio', () => {
        expect(slicesOf({ COBOL: 3, JAVA: 0 })).toEqual([{ key: 'COBOL', label: 'COBOL', total: 3 }]);
    });

    it('o primeiro gráfico: recrutadores por domínio, com freelancer, Outras e o aviso de hora em hora (2026-12-04)', () => {
        const domains = pies[0];
        expect(domains.id).toBe('recruiterDomains');
        expect(domains.help).toBe('Atenção: esse gráfico muda de hora em hora');
        expect(slicesOf({ freelancer: 4616, others: 2000, 'stefanini.com': 19 }, domains.labels).map((slice) => slice.label)).toEqual(['Recrutadores com e-mail pessoal', 'Outras', 'stefanini.com']);
    });

    it('mostra o total geral com separador de milhar', () => {
        expect(totalLabel(1234)).toBe('Total: 1.234');
    });

    it('rotula as áreas e os recrutadores com e-mail pessoal', () => {
        const areas = pies.find((pie) => pie.id == 'resumeTypes');
        const domains = pies.find((pie) => pie.id == 'viewerDomains');
        expect(slicesOf({ '1': 45 }, areas?.labels)[0].label).toBe('Tecnologia da Informação');
        expect(slicesOf({ freelancer: 52, 'onias.site': 39 }, domains?.labels).map((slice) => slice.label)).toEqual(['Recrutadores com e-mail pessoal', 'onias.site']);
        expect(pies.find((pie) => pie.id == 'resumeSituation')?.title).toBe('Situação do Currículo');
    });

    it('mostra os gráficos na ordem pedida em 2026-12-04', () => {
        expect(pies.map((pie) => pie.title)).toEqual([
            'Quem recebe os nossos currículos',
            'Empresas que mais veem currículos',
            'Consultorias / Empresas já contratantes',
            'Origem dos recrutadores',
            'Objetivos dos usuários',
            'Origem do usuário',
            'Origem x objetivo do usuário',
            'Áreas dos currículos',
            'Situação do Currículo',
            'Regiões metropolitanas dos CVs',
            'Skills indesejadas pelos candidatos',
            'Skills mais pedidas na história do telegram',
            'Chamados abertos por tipo',
            'Sugestões de associação de hierarquia de habilidades',
            'Sugestões de desassociação de hierarquia de habilidades',
            'Sugestões de novas habilidades',
        ]);
    });

    it('rotula a situação das sugestões (2026-11-20)', () => {
        for (const id of ['hierarchyAddStatuses', 'hierarchyRemoveStatuses', 'skillSuggestionStatuses']) {
            const pie = pies.find((candidate) => candidate.id == id);
            const slices = slicesOf({ pending: 3, approved: 2, rejected: 1 }, pie?.labels);
            expect(slices.map((slice) => slice.label)).toEqual(['Pendente', 'Aprovado', 'Rejeitado']);
        }
    });

    it('deixa os recrutadores legacy fora da origem dos recrutadores e do total', () => {
        const sources = pies.find((pie) => pie.id == 'recruiterSources');
        const slices = slicesOf({ legacy: 36364, telegram: 4297, login: 2, support: 1 }, sources?.labels, sources?.excluded);
        expect(slices.map((slice) => slice.key)).toEqual(['telegram', 'login', 'support']);
        expect(slices.reduce((sum, slice) => sum + slice.total, 0)).toBe(4300);
    });

    it('rotula o alcance dos ddds dos currículos', () => {
        const scopes = pies.find((pie) => pie.id == 'resumeRegionScopes');
        const slices = slicesOf({ homeOfficeOnly: 4, oneRegion: 3, severalRegions: 2, anyRegion: 1 }, scopes?.labels);
        expect(slices.map((slice) => slice.label)).toEqual([
            'Aceita somente HomeOffice',
            'Trabalha em apenas uma região',
            'Trabalha em mais de uma região',
            'Trabalha em qualquer região',
        ]);
    });

    it('preenche com zero os períodos sem contagem', () => {
        const periods = [
            { key: '20261113', label: '13' },
            { key: '20261114', label: '14' },
        ];
        expect(newUsersSeries({ '20261114': 20 }, periods)).toEqual([{ name: 'Novos usuários', data: [0, 20] }]);
    });
});
