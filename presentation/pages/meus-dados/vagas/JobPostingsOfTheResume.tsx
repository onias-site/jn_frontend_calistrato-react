'use client';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Loader } from '@mantine/core';
import JnAjax from '@/app/JnAjax';
import { GridPagination, paginate } from '@/presentation/components/source/GridPagination';
import { NotLoggedMessage } from '@/presentation/components/not-logged/NotLoggedMessage';
import { JobPostingOfTheResume, newestPostsFirst, publishedAtLabel, weekLabel } from './resumeJobPostingsData';

type Situation = 'loading' | 'loaded' | 'notLogged' | 'noResume' | 'inactiveResume' | 'error';

const messages: Record<'loading' | 'error', string> = {
    loading: 'Carregando as vagas publicadas nesta semana para o seu currículo...',
    error: 'Não foi possível carregar as vagas publicadas agora. Tente de novo em alguns instantes.',
};

const JOB_POSTINGS_URI = 'resume/{email}/job-postings';

/**
 * Meus dados → Minhas vagas, aba "Vagas publicadas" (?tab=posts, desde 2026-12-01): as vagas que o suporte publicou nesta
 * semana (de domingo a sábado) e cuja busca de currículos achou o currículo do candidato logado, as mais recentes
 * primeiro, cada uma com o texto e o momento da publicação. A lista é lida pelo id do currículo; por isso exige login.
 * Um candidato sem currículo é convidado a cadastrá-lo; um com o currículo inativo (a API responde 301), a reativá-lo.
 */
export const JobPostingsOfTheResume = () => {
    const [situation, setSituation] = useState<Situation>('loading');
    const [jobPostings, setJobPostings] = useState<JobPostingOfTheResume[]>([]);
    const [page, setPage] = useState(1);

    const load = () => {
        setSituation('loading');
        const callbacks: any = {};
        callbacks[200] = (response: any) => {
            setJobPostings(newestPostsFirst(response.jobPostings || []));
            setSituation('loaded');
        };
        callbacks[404] = () => setSituation('noResume');
        callbacks[301] = () => setSituation('inactiveResume');
        callbacks[401] = () => {
            // sem login o JnAjax chama o 401 antes de enviar, e não desliga o carregamento que já ligou
            JnAjax.setNotLoading()();
            setSituation('notLogged');
        };
        callbacks['onUnexpectedHttpStatus'] = () => setSituation('error');
        // GET sem corpo
        JnAjax.doACachedRequest(JOB_POSTINGS_URI, callbacks, 'GET', null as any, {}, 'http://localhost:8081');
    };

    useEffect(load, []);

    if (situation == 'notLogged') {
        return (
            <div className="panel">
                <NotLoggedMessage before="Você não está logado! Caso tenha cadastrado currículo conosco," after="para ver as vagas publicadas nesta semana para o seu currículo." onLoggedIn={load} />
            </div>
        );
    }

    if (situation == 'inactiveResume') {
        return (
            <div className="panel">
                O seu currículo está inativo.{' '}
                <Link href="/meus-dados/sobre-mim" className="text-primary underline">
                    Reative o seu currículo
                </Link>{' '}
                para ver as vagas publicadas para ele.
            </div>
        );
    }

    if (situation == 'noResume') {
        return (
            <div className="panel">
                Você ainda não tem um currículo ativo.{' '}
                <Link href="/meus-dados/sobre-mim" className="text-primary underline">
                    Cadastre o seu currículo
                </Link>{' '}
                para ver as vagas publicadas para ele.
            </div>
        );
    }

    if (situation == 'loading') {
        return (
            <div role="status" className="panel flex items-center gap-3">
                <Loader size="md" />
                <span>{messages.loading}</span>
            </div>
        );
    }

    if (situation != 'loaded') return <div className="panel">{messages[situation]}</div>;

    const week = weekLabel(new Date());

    if (jobPostings.length == 0) {
        return <div className="panel">Nenhuma vaga publicada nesta semana ({week}) encontrou o seu currículo até agora. Volte em outro momento.</div>;
    }

    const { pageRows } = paginate(jobPostings, page);
    const changePage = (chosen: number) => {
        setPage(chosen);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
        <div className="space-y-4">
            <h5 className="text-lg font-semibold">
                {jobPostings.length} {jobPostings.length == 1 ? 'vaga publicada' : 'vagas publicadas'} nesta semana ({week}) para o seu currículo
            </h5>
            {pageRows.map((jobPosting) => (
                <div key={jobPosting.id} className="panel space-y-2">
                    <div className="text-sm text-gray-600 dark:text-gray-400">Publicada em {publishedAtLabel(jobPosting.timestamp)}</div>
                    <p className="whitespace-pre-line break-words text-sm">{jobPosting.description}</p>
                </div>
            ))}
            <GridPagination total={jobPostings.length} page={page} onChange={changePage} />
        </div>
    );
};
