'use client';

import React, { useState } from 'react';
import { Anchor, Loader } from '@mantine/core';
import PubSub from 'pubsub-js';
import JnAjax from '@/app/JnAjax';
import { HelpButton } from '@/presentation/components/source/HelpButton';
import { RegioesStore } from '@/presentation/menus/areaLeft/MenuLeftMyData/SubMenuMyResume/tabs/TabFilter/RegioesComponent';
import { TabOptionsStore } from '@/presentation/menus/areaLeft/MenuLeftMyData/SubMenuMyResume/tabs/TabFilter/FormFilter';
import { TabResumeStore } from '@/presentation/menus/areaLeft/MenuLeftMyData/SubMenuMyResume/tabs/TabResume/FormResume';
import { TabSkillStore } from '@/presentation/menus/areaLeft/MenuLeftMyData/SubMenuMyResume/tabs/TabSkills/TabSkills';

export type ClaimType = 'clt' | 'pj';

export interface ClaimSuggestionProps {
    claimType: ClaimType;
    setValue: (value: number) => void;
    minValue: number;
    maxValue: number;
}

// "qualquer estado / cidade" é só uma opção da tela, como no salvar do currículo
const anyRegion = '0';

const getExplanation = (claimType: ClaimType) =>
    `Sugerimos pretensão salarial ${claimType} de acordo com perfis semelhantes ao seu em habilidades nas mesmas regiões metropolitanas que voce cadastrou e o nível de experiência que você declarou`;

/**
 * O que o formulário tem até agora e serve à sugestão (POST resume/{email}/claim-suggestion, desde 2026-12-03): a área,
 * as regiões, os anos de experiência e as habilidades do currículo (só as do currículo de tecnologia), mesmo antes de
 * salvar. O que não foi preenchido não vai, e o backend sugere sem esse filtro.
 */
const getTheResumeBeingFilled = () => {
    const { resumeType } = TabResumeStore.getState();
    const { regioesSelecionadas } = RegioesStore.getState();
    const { experience } = TabOptionsStore.getState();
    const resumeTypeId = resumeType.id;
    const body: any = { resumeType: resumeTypeId };
    const ddd = regioesSelecionadas.filter((region: any) => region != anyRegion).map((region: any) => Number(region));
    ddd.length && (body.ddd = ddd);
    experience !== '' && (body.experience = Number(experience));
    const isTechResume = resumeTypeId == 1;
    const skillsContext = isTechResume ? TabSkillStore.getState().loadSkillsContext() || [] : [];
    const skillsOfTheResume = skillsContext.filter((skill: any) => skill && skill.type == 'skillsFromResume' && typeof skill.skill == 'string');
    const skill = Array.from(new Set(skillsOfTheResume.map((skill: any) => skill.skill)));
    skill.length && (body.skill = skill);
    return body;
};

/**
 * O link "Sugerir pretensão clt|pj" ao lado do campo da pretensão, com a explicação no title e no botão "?": preenche o
 * campo com a média das pretensões dos perfis semelhantes ao currículo (habilidades, nível de experiência e regiões).
 */
export const ClaimSuggestion: React.FC<ClaimSuggestionProps> = ({ claimType, setValue, minValue, maxValue }) => {
    const [loading, setLoading] = useState(false);
    const label = `Sugerir pretensão ${claimType}`;
    const explanation = getExplanation(claimType);

    const suggest = () => {
        if (loading) return;
        setLoading(true);
        const callbacks: any = {};
        callbacks['afterHttpRequest'] = () => setLoading(false);
        callbacks['retryAfterAuthentication'] = suggest;
        callbacks[200] = (response: any) => {
            const suggestion = Number(response && response[`${claimType}Suggestion`]);
            if (!suggestion) {
                PubSub.publish('showMessage', {
                    summary: 'Sem sugestão',
                    detail: `Ainda não há perfis semelhantes ao seu com pretensão ${claimType} informada.`,
                    severity: 'warn',
                });
                return;
            }
            const valueInTheRange = Math.min(maxValue, Math.max(minValue, suggestion));
            setValue(valueInTheRange);
            // quantos currículos (o do próprio candidato fica de fora) informaram essa pretensão e entraram na média
            const resumes = Number(response[`${claimType}Resumes`]) || 0;
            const base = resumes == 1 ? '1 currículo semelhante ao seu' : `${resumes} currículos semelhantes ao seu`;
            PubSub.publish('showMessage', {
                summary: `Pretensão ${claimType} sugerida: R$ ${valueInTheRange.toLocaleString('pt-BR')}`,
                detail: `Média da pretensão ${claimType} de ${base}. Ajuste se quiser.`,
            });
        };
        const body = getTheResumeBeingFilled();
        JnAjax.doAnAjaxRequest('resume/{email}/claim-suggestion', callbacks, 'POST', body, {}, 'http://localhost:8081');
    };

    return (
        <div className="flex items-center gap-1 pb-2">
            <Anchor component="button" type="button" size="sm" title={explanation} onClick={suggest} disabled={loading}>
                {label}
            </Anchor>
            {loading && <Loader size="xs" />}
            <HelpButton title={label} explanation={explanation} tooltip={explanation} size={16} />
        </div>
    );
};
