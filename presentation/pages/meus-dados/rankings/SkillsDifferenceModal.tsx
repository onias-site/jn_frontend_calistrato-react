'use client';
import React, { useEffect, useState } from 'react';
import JnAjax from '@/app/JnAjax';
import { Modal } from '@/presentation/components/source/Modal';

const API = 'http://localhost:8081';

/** A resposta de GET resume/{email}/rankings/skills-difference: as três listas de habilidades, em ordem alfabética. */
type SkillsDifference = { onlyInTheRankedResume: string[]; onlyInMyResume: string[]; inBothResumes: string[] };

type Situation = 'loading' | 'loaded' | 'inactive' | 'noResume' | 'error';

/** Uma das três listas do modal: o título, quantas são e as habilidades em etiquetas. */
const SkillList = ({ title, skills, emptyMessage }: { title: string; skills: string[]; emptyMessage: string }) => (
    <div className="mb-5">
        <h6 className="mb-2 font-semibold">
            {title} ({skills.length})
        </h6>
        {skills.length == 0 ? (
            <div className="text-white-dark">{emptyMessage}</div>
        ) : (
            <div className="flex flex-wrap gap-2">
                {skills.map((skill) => (
                    <span key={skill} className="rounded bg-white-light/60 px-2 py-1 text-sm dark:bg-dark">
                        {skill}
                    </span>
                ))}
            </div>
        )}
    </div>
);

/**
 * O modal "Ver diferença para o meu cv" dos grids da tela "Rankings deste mês" (desde 2026-12-10): busca no backend as
 * habilidades do currículo da linha (pela chave dela: o id do currículo ou o LinkedIn liberado) e as compara com as do
 * currículo do usuário logado, em três listas: as que só o currículo da linha tem, as que só o do usuário tem e as que
 * os dois têm.
 */
export const SkillsDifferenceModal = ({ rankingKey, onClose }: { rankingKey: string; onClose: () => void }) => {
    const [situation, setSituation] = useState<Situation>('loading');
    const [difference, setDifference] = useState<SkillsDifference>({ onlyInTheRankedResume: [], onlyInMyResume: [], inBothResumes: [] });

    useEffect(() => {
        if (!rankingKey) return;
        setSituation('loading');
        const callbacks: any = {};
        callbacks[200] = (response: SkillsDifference) => {
            setDifference({
                onlyInTheRankedResume: response.onlyInTheRankedResume || [],
                onlyInMyResume: response.onlyInMyResume || [],
                inBothResumes: response.inBothResumes || [],
            });
            setSituation('loaded');
        };
        callbacks[301] = () => setSituation('inactive');
        callbacks[404] = () => setSituation('noResume');
        callbacks['onUnexpectedHttpStatus'] = () => setSituation('error');
        // GET sem corpo: com {} o jQuery poria "?{}" na URL
        JnAjax.doAnAjaxRequest(`resume/{email}/rankings/skills-difference?key=${encodeURIComponent(rankingKey)}`, callbacks, 'GET', null as any, {}, API);
    }, [rankingKey]);

    return (
        <Modal visible={!!rankingKey} setVisible={(visible) => visible || onClose()} title="Diferença para o meu cv" size="lg">
            {situation == 'loading' && <div className="text-white-dark">Carregando...</div>}
            {situation == 'inactive' && <div className="text-white-dark">Seu currículo está inativo. Reative-o para comparar as habilidades.</div>}
            {situation == 'noResume' && <div className="text-white-dark">Não foi possível comparar: cadastre seu currículo, ou este currículo não está mais disponível.</div>}
            {situation == 'error' && <div className="text-danger">Não foi possível carregar as habilidades.</div>}
            {situation == 'loaded' && (
                <>
                    <SkillList title="Existem neste cv e não existem no meu" skills={difference.onlyInTheRankedResume} emptyMessage="Nenhuma." />
                    <SkillList title="Não existem neste cv e existem no meu" skills={difference.onlyInMyResume} emptyMessage="Nenhuma." />
                    <SkillList title="Existem nos dois cvs" skills={difference.inBothResumes} emptyMessage="Nenhuma." />
                </>
            )}
        </Modal>
    );
};
