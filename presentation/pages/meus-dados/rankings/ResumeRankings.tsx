'use client';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Checkbox, Tabs } from '@mantine/core';
import PubSub from 'pubsub-js';
import JnAjax from '@/app/JnAjax';
import { NotLoggedMessage } from '@/presentation/components/not-logged/NotLoggedMessage';
import { GridPagination, paginate } from '@/presentation/components/source/GridPagination';
import { SkillsDifferenceModal } from './SkillsDifferenceModal';
import { PostJobPosting } from './PostJobPosting';

const API = 'http://localhost:8081';

/** Quanto esperar para reler os rankings depois do checkbox: a gravação do endereço liberado é assíncrona. */
const ASYNC_WRITE_WAIT_MS = 3000;

/** Uma linha de um ranking: o LinkedIn liberado ou o id do currículo, e o total dele. */
type RankingRow = { key: string; total: number; linkedin: boolean };

/** O lugar do currículo do usuário num ranking: a posição a partir de 1 (0 quando não está nele) e o total. */
type Place = { position: number; total: number };

/** O currículo do usuário logado nos rankings. */
type Mine = { linkedinAddress: string; linkedinAllowed: boolean; active: boolean; views: Place; jobPostings: Place };

/** A resposta de GET resume/{email}/rankings: os dois rankings, do maior total para o menor, e o lugar do usuário. */
type Rankings = { views: RankingRow[]; jobPostings: RankingRow[]; mine?: Mine };

type RankingName = 'views' | 'jobPostings';

type Situation = 'loading' | 'loaded' | 'notLogged' | 'error';

const noPlace: Place = { position: 0, total: 0 };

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

/** O informativo de cada aba: em que lugar do ranking o currículo do usuário logado está. */
const MyPlace = ({ mine, place, totalName }: { mine?: Mine; place: Place; totalName: string }) => {
    if (!mine || !mine.active) {
        return <div className="mb-4 rounded bg-white-light/40 p-3 text-white-dark">Você não tem currículo ativo, por isso ele não aparece neste ranking.</div>;
    }
    if (place.position == 0) {
        return <div className="mb-4 rounded bg-white-light/40 p-3 text-white-dark">Seu currículo ainda não aparece neste ranking.</div>;
    }
    return (
        <div className="mb-4 rounded bg-primary-light p-3 font-semibold text-primary">
            Seu currículo está em {place.position}º lugar neste ranking, com {place.total} {totalName}.
        </div>
    );
};

/**
 * O grid de um ranking, paginado, com a posição (#) a partir de 1; a linha do currículo do usuário fica destacada. A
 * coluna depois do total (#) tem o link "Ver diferença para o meu cv", que abre o modal da comparação das habilidades (a linha
 * do próprio usuário não o tem).
 */
const RankingGrid = ({
    rows,
    totalTitle,
    emptyMessage,
    myPosition,
    onCompare,
}: {
    rows: RankingRow[];
    totalTitle: string;
    emptyMessage: string;
    myPosition: number;
    onCompare: (rankingKey: string) => void;
}) => {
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
                            <th>#</th>
                        </tr>
                    </thead>
                    <tbody>
                        {pageRows.map((row, pageIndex) => {
                            const position = first + pageIndex + 1;
                            const isMine = position == myPosition;
                            return (
                                <tr key={row.key} className={isMine ? 'bg-primary-light font-semibold' : ''}>
                                    <td>{position}</td>
                                    <td>
                                        <KeyCell row={row} />
                                        {isMine && <span className="text-primary ltr:ml-2 rtl:mr-2">(você)</span>}
                                    </td>
                                    <td className="text-right font-semibold">{row.total}</td>
                                    <td>
                                        {!isMine && (
                                            <button type="button" className="text-primary hover:underline" onClick={() => onCompare(row.key)}>
                                                Ver diferença para o meu cv
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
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
 * Acima das abas, o checkbox libera (POST) ou retira (DELETE) o LinkedIn do usuário de vis_allow_linkedin_viewing, cuja
 * gravação é assíncrona: os rankings são relidos alguns segundos depois. Cada aba informa o lugar do currículo do usuário.
 * Uma leitura só (GET resume/{email}/rankings), que exige login: quem não está logado vê a faixa com o link que abre o
 * modal de login, e a busca é repetida ao entrar.
 */
const RANKINGS_URI = 'resume/{email}/rankings';

export const ResumeRankings = () => {
    const [situation, setSituation] = useState<Situation>('loading');
    const [rankings, setRankings] = useState<Rankings>({ views: [], jobPostings: [] });
    const [linkedinShown, setLinkedinShown] = useState(false);
    const [saving, setSaving] = useState(false);
    // a chave da linha cujo cv é comparado com o do usuário; vazia, o modal fica fechado
    const [comparedKey, setComparedKey] = useState('');

    // keepTheCheckbox: depois de mudar o checkbox, a releitura pode chegar antes da gravação assíncrona, e não o desfaz
    const load = (keepTheCheckbox = false) => {
        keepTheCheckbox || setSituation('loading');
        const callbacks: any = {};
        callbacks[200] = (response: Rankings) => {
            setRankings({ views: response.views || [], jobPostings: response.jobPostings || [], mine: response.mine });
            keepTheCheckbox || setLinkedinShown(!!response.mine?.linkedinAllowed);
            // a releitura depois do checkbox pode ter chegado antes da gravação assíncrona: não fica guardada
            keepTheCheckbox && JnAjax.forgetPersistedRequestOfTheUser(RANKINGS_URI, API);
            setSituation('loaded');
        };
        callbacks[401] = () => {
            // sem login o JnAjax chama o 401 antes de enviar, e não desliga o carregamento que já ligou
            JnAjax.setNotLoading()();
            setSituation('notLogged');
        };
        callbacks['onUnexpectedHttpStatus'] = () => setSituation('error');
        // a resposta 200 fica no localStorage por 1 hora (desde 2026-12-14); mudar o checkbox a descarta
        JnAjax.doAPersistedRequestOfTheUser(RANKINGS_URI, callbacks, API);
    };

    useEffect(() => load(), []);

    const changeTheLinkedinViewing = (show: boolean) => {
        setLinkedinShown(show);
        setSaving(true);
        const undo = (summary: string, detail: string) => {
            setLinkedinShown(!show);
            PubSub.publish('showMessage', { summary, detail, severity: 'warn' });
        };
        const callbacks: any = {};
        callbacks['afterHttpRequest'] = () => setSaving(false);
        callbacks[200] = () => {
            const detail = show ? 'Seu LinkedIn passa a aparecer nos rankings.' : 'Seu LinkedIn deixa de aparecer nos rankings.';
            PubSub.publish('showMessage', { summary: 'Preferência salva', detail });
            JnAjax.forgetPersistedRequestOfTheUser(RANKINGS_URI, API);
            setTimeout(() => load(true), ASYNC_WRITE_WAIT_MS);
        };
        callbacks[301] = () => undo('Currículo inativo', 'Reative o seu currículo para escolher se o LinkedIn aparece nos rankings.');
        callbacks[404] = () => undo('Sem currículo', 'Cadastre o seu currículo para escolher se o LinkedIn aparece nos rankings.');
        callbacks[401] = () => {
            JnAjax.setNotLoading()();
            setLinkedinShown(!show);
            setSituation('notLogged');
        };
        callbacks['onUnexpectedHttpStatus'] = () => undo('Não foi possível salvar', 'Tente de novo em alguns instantes.');
        JnAjax.doAnAjaxRequest('resume/{email}/linkedin-viewing', callbacks, show ? 'POST' : 'DELETE', {}, {}, API);
    };

    if (situation == 'notLogged') {
        return (
            <div className="panel mt-6">
                <NotLoggedMessage before="Você não está logado!" after="para ver os rankings dos currículos." onLoggedIn={() => load()} />
            </div>
        );
    }
    if (situation == 'loading') return <div className="panel mt-6 text-white-dark">Carregando...</div>;
    if (situation == 'error') return <div className="panel mt-6 text-danger">Não foi possível carregar os rankings.</div>;
    const mine = rankings.mine;
    const placeIn = (ranking: RankingName): Place => (mine && mine[ranking]) || noPlace;
    return (
        <div className="panel mt-6">
            {mine?.active ? (
                <Checkbox
                    className="mb-5"
                    label="exibir meu endereço linkedin para quem for ver estes rankings"
                    checked={linkedinShown}
                    disabled={saving}
                    onChange={(event) => changeTheLinkedinViewing(event.currentTarget.checked)}
                />
            ) : (
                // sem currículo ativo não há LinkedIn a exibir: o link leva ao formulário do currículo
                <Link href="/meus-dados/meu-curriculo" className="mb-5 block font-semibold text-primary hover:underline">
                    Para ver como você vai ficar nestes rankings, cadastre seu cv conosco
                </Link>
            )}
            <PostJobPosting />
            <Tabs defaultValue="views">
                {/* numa tela estreita as abas rolam na horizontal em vez de quebrar o nome em duas linhas */}
                <Tabs.List className="mb-5 flex-nowrap overflow-x-auto">
                    <Tabs.Tab value="views" className="whitespace-nowrap font-semibold">
                        CVs mais visualizados
                    </Tabs.Tab>
                    <Tabs.Tab value="jobPostings" className="whitespace-nowrap font-semibold">
                        Cvs que mais recebem vagas
                    </Tabs.Tab>
                </Tabs.List>
                <Tabs.Panel value="views">
                    <MyPlace mine={mine} place={placeIn('views')} totalName={placeIn('views').total == 1 ? 'visualização' : 'visualizações'} />
                    <RankingGrid rows={rankings.views} totalTitle="Visualizações" emptyMessage="Nenhum currículo visualizado ainda." myPosition={placeIn('views').position} onCompare={setComparedKey} />
                </Tabs.Panel>
                <Tabs.Panel value="jobPostings">
                    <MyPlace mine={mine} place={placeIn('jobPostings')} totalName={placeIn('jobPostings').total == 1 ? 'vaga' : 'vagas'} />
                    <RankingGrid rows={rankings.jobPostings} totalTitle="Vagas" emptyMessage="Nenhum currículo achado por vagas ainda." myPosition={placeIn('jobPostings').position} onCompare={setComparedKey} />
                </Tabs.Panel>
            </Tabs>
            <SkillsDifferenceModal rankingKey={comparedKey} onClose={() => setComparedKey('')} />
        </div>
    );
};
