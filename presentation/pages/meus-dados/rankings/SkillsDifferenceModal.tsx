'use client';
import React, { useEffect, useState } from 'react';
import { Accordion } from '@mantine/core';
import JnAjax from '@/app/JnAjax';
import { Modal } from '@/presentation/components/source/Modal';

const API = 'http://localhost:8081';

/** A resposta de GET resume/{email}/rankings/skills-difference: as três listas de habilidades, em ordem alfabética. */
type SkillsDifference = { onlyInTheRankedResume: string[]; onlyInMyResume: string[]; inBothResumes: string[] };

type Situation = 'loading' | 'loaded' | 'inactive' | 'noResume' | 'error';

/** Uma das três listas do modal, num item de accordion: o título com quantas são e, aberto, as habilidades em etiquetas. */
const SkillList = ({ value, title, skills, emptyMessage }: { value: string; title: string; skills: string[]; emptyMessage: string }) => (
    <Accordion.Item value={value}>
        <Accordion.Control>
            <span className="font-semibold">
                {title} ({skills.length})
            </span>
        </Accordion.Control>
        <Accordion.Panel>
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
        </Accordion.Panel>
    </Accordion.Item>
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
        // a resposta 200 fica no localStorage por 1 hora (desde 2026-12-14)
        JnAjax.doAPersistedRequestOfTheUser(`resume/{email}/rankings/skills-difference?key=${encodeURIComponent(rankingKey)}`, callbacks, API);
    }, [rankingKey]);

    return (
        <Modal visible={!!rankingKey} setVisible={(visible) => visible || onClose()} title="Diferença para o meu cv" size="lg">
            {situation == 'loading' && <div className="text-white-dark">Carregando...</div>}
            {situation == 'inactive' && <div className="text-white-dark">Seu currículo está inativo. Reative-o para comparar as habilidades.</div>}
            {situation == 'noResume' && <div className="text-white-dark">Não foi possível comparar: cadastre seu currículo, ou este currículo não está mais disponível.</div>}
            {situation == 'error' && <div className="text-danger">Não foi possível carregar as habilidades.</div>}
            {situation == 'loaded' && (
                // os três começam fechados; mais de um pode ficar aberto ao mesmo tempo
                <Accordion multiple defaultValue={[]} variant="separated">
                    <SkillList value="onlyInTheRankedResume" title="Existem neste cv e não existem no meu" skills={difference.onlyInTheRankedResume} emptyMessage="Nenhuma." />
                    <SkillList value="onlyInMyResume" title="Não existem neste cv e existem no meu" skills={difference.onlyInMyResume} emptyMessage="Nenhuma." />
                    <SkillList value="inBothResumes" title="Existem nos dois cvs" skills={difference.inBothResumes} emptyMessage="Nenhuma." />
                </Accordion>
            )}
        </Modal>
    );
};
