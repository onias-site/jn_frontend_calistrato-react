'use client';
import React, { useEffect, useState } from 'react';
import { Tabs } from '@mantine/core';
import JnAjax from '@/app/JnAjax';
import { NotLoggedMessage } from '@/presentation/components/not-logged/NotLoggedMessage';
import { GridPagination, paginate } from '@/presentation/components/source/GridPagination';

const API = 'http://localhost:8081';

/** Uma linha de um ranking: o LinkedIn liberado ou o id do currículo, e o total dele. */
type RankingRow = { key: string; total: number; linkedin: boolean };

/** A resposta de GET statistics/resumes/rankings: os dois rankings, do maior total para o menor. */
type Rankings = { views: RankingRow[]; jobPostings: RankingRow[] };

type Situation = 'loading' | 'loaded' | 'notLogged' | 'error';

/** A chave de uma linha: o LinkedIn liberado vira link; o id do currículo não revela o dono, então aparece abreviado. */
const KeyCell = ({ row }: { row: RankingRow }) => {
    if (row.linkedin) {
        return (
            <a href={row.key} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                {row.key}
            </a>
        );
    }
    return (
        <span className="text-white-dark" title={row.key}>
            Currículo anônimo ({row.key.slice(0, 10)})
        </span>
    );
};

/** O grid de um ranking, paginado, com a posição (#) a partir de 1. */
const RankingGrid = ({ rows, totalTitle, emptyMessage }: { rows: RankingRow[]; totalTitle: string; emptyMessage: string }) => {
    const [page, setPage] = useState(1);
    const { first, pageRows } = paginate(rows, page);

    if (rows.length == 0) return <div>{emptyMessage}</div>;
    return (
        <>
            <div className="table-responsive">
                <table className="table-hover">
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Currículo</th>
                            <th className="text-right">{totalTitle}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {pageRows.map((row, pageIndex) => (
                            <tr key={row.key}>
                                <td>{first + pageIndex + 1}</td>
                                <td>
                                    <KeyCell row={row} />
                                </td>
                                <td className="text-right font-semibold">{row.total}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <GridPagination total={rows.length} page={page} onChange={setPage} />
        </>
    );
};

/**
 * A tela "Meus dados → Rankings" (desde 2026-12-10): duas abas, cada uma com o grid de um dos grupos de totais dos
 * currículos no jn_grouper, do maior total para o menor. "Mais visualizados": quantos recrutadores viram cada currículo;
 * "Mais achados por vagas": quantas vagas do bot de suporte acharam cada currículo. Só os currículos ativos entram. O
 * currículo cujo LinkedIn tem a visualização liberada aparece pelo endereço; os demais, pelo id, que não revela o dono.
 * Uma leitura só (GET resume/{email}/rankings), que exige login: quem não está logado vê a faixa com o link que abre o
 * modal de login, e a busca é repetida ao entrar.
 */
export const ResumeRankings = () => {
    const [situation, setSituation] = useState<Situation>('loading');
    const [rankings, setRankings] = useState<Rankings>({ views: [], jobPostings: [] });

    const load = () => {
        setSituation('loading');
        const callbacks: any = {};
        callbacks[200] = (response: Rankings) => {
            setRankings({ views: response.views || [], jobPostings: response.jobPostings || [] });
            setSituation('loaded');
        };
        callbacks[401] = () => {
            // sem login o JnAjax chama o 401 antes de enviar, e não desliga o carregamento que já ligou
            JnAjax.setNotLoading()();
            setSituation('notLogged');
        };
        callbacks['onUnexpectedHttpStatus'] = () => setSituation('error');
        // GET sem corpo: com {} o jQuery poria "?{}" na URL
        JnAjax.doACachedRequest('resume/{email}/rankings', callbacks, 'GET', null as any, {}, API);
    };

    useEffect(load, []);

    if (situation == 'notLogged') {
        return (
            <div className="panel mt-6">
                <NotLoggedMessage before="Você não está logado!" after="para ver os rankings dos currículos." onLoggedIn={load} />
            </div>
        );
    }
    if (situation == 'loading') return <div className="panel mt-6 text-white-dark">Carregando...</div>;
    if (situation == 'error') return <div className="panel mt-6 text-danger">Não foi possível carregar os rankings.</div>;
    return (
        <Tabs defaultValue="views" className="panel mt-6">
            {/* numa tela estreita as abas rolam na horizontal em vez de quebrar o nome em duas linhas */}
            <Tabs.List className="mb-5 flex-nowrap overflow-x-auto">
                <Tabs.Tab value="views" className="whitespace-nowrap font-semibold">
                    Mais visualizados
                </Tabs.Tab>
                <Tabs.Tab value="jobPostings" className="whitespace-nowrap font-semibold">
                    Mais achados por vagas
                </Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="views">
                <RankingGrid rows={rankings.views} totalTitle="Visualizações" emptyMessage="Nenhum currículo visualizado ainda." />
            </Tabs.Panel>
            <Tabs.Panel value="jobPostings">
                <RankingGrid rows={rankings.jobPostings} totalTitle="Vagas" emptyMessage="Nenhum currículo achado por vagas ainda." />
            </Tabs.Panel>
        </Tabs>
    );
};
