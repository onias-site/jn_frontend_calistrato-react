'use client';
import React, { useState } from 'react';
import { notify } from '@/presentation/components/source/notify';
import { Loader } from '@mantine/core';
import JnAjax from '@/app/JnAjax';
import { Modal } from '@/presentation/components/source/Modal';
import IconCircleCheck from '@/presentation/icons/icon-circle-check';
import IconXCircle from '@/presentation/icons/icon-x-circle';
import { ResumeCopy, hasSkillsInTheCopy, readResumeCopy, resumeCopyFromSavedResume, savedResumeFrom, saveResumeCopy } from '@/presentation/components/resume-copy/resumeCopy';

const API = 'http://localhost:8081';

/** A resposta de skills/jobPostingComparison: as habilidades da vaga que o currículo tem e as que lhe faltam. */
type JobPostingComparison = { commonSkills: string[]; missingSkills: string[] };

const UNEXPECTED = 'Não foi possível comparar a vaga com o seu currículo agora. Tente de novo em alguns instantes.';

const warn = (detail: string) => notify({ summary: 'Atenção', detail, severity: 'warn' });

/** Uma lista de habilidades em etiquetas, ou a frase de quando não há nenhuma. */
const SkillList = ({ skills, empty, className }: { skills: string[]; empty: string; className: string }) => {
    if (skills.length == 0) return <p className="text-sm text-gray-600 dark:text-gray-400">{empty}</p>;
    return (
        <ul className="flex flex-wrap gap-2">
            {skills.map((skill) => (
                <li key={skill} className={`rounded px-2 py-1 text-sm font-semibold ${className}`}>
                    {skill}
                </li>
            ))}
        </ul>
    );
};

/**
 * O link "Porque vejo esta vaga" de cada vaga da aba "Vagas do linkedin" (desde 2026-12-02): o clique manda ao backend o
 * texto da vaga e as habilidades do currículo (as dele e as implícitas, da cópia guardada no navegador ou, sem ela, lidas
 * de novo do backend) e mostra num modal as habilidades da vaga que o currículo tem e as que lhe faltam, achadas no texto
 * pela mesma busca de habilidades que levou a vaga ao currículo (VisBusinessCompareTheJobPostingWithTheResume).
 */
export const WhyISeeThisJobPosting = ({ description }: { description: string }) => {
    const [visible, setVisible] = useState(false);
    const [comparison, setComparison] = useState<JobPostingComparison | null>(null);

    const compare = (copy: ResumeCopy) => {
        const callbacks: any = {};
        callbacks[200] = (response: any) =>
            setComparison({ commonSkills: response.commonSkills || [], missingSkills: response.missingSkills || [] });
        callbacks['onUnexpectedHttpStatus'] = () => {
            setVisible(false);
            warn(UNEXPECTED);
        };
        const requestBody = { text: description, resumeSkills: copy.skills };
        JnAjax.doAnAjaxRequest('skills/jobPostingComparison', callbacks, 'POST', requestBody as any, {}, API);
    };

    // sem a cópia do currículo no navegador (ou com uma cópia antiga, sem as habilidades), ela é lida de novo do backend
    const loadTheResumeAndCompare = () => {
        const callbacks: any = {};
        callbacks[401] = () => {
            JnAjax.setNotLoading()();
            setVisible(false);
            JnAjax.getHandler401(open)();
        };
        callbacks[200] = (response: any) => {
            const savedResume = savedResumeFrom(response);
            if (!savedResume) {
                setVisible(false);
                warn('Cadastre o seu currículo para comparar as vagas com ele.');
                return;
            }
            const copy = resumeCopyFromSavedResume(savedResume);
            saveResumeCopy(copy);
            compare(copy);
        };
        callbacks['onUnexpectedHttpStatus'] = () => {
            setVisible(false);
            warn(UNEXPECTED);
        };
        JnAjax.doAnAjaxRequest('resume/{email}', callbacks, 'GET', null as any, {}, API);
    };

    const open = () => {
        setComparison(null);
        setVisible(true);
        const copy = readResumeCopy();
        if (copy && hasSkillsInTheCopy(copy)) {
            compare(copy);
            return;
        }
        loadTheResumeAndCompare();
    };

    return (
        <>
            <button type="button" className="text-sm font-semibold text-primary underline hover:no-underline" onClick={open}>
                Porque vejo esta vaga?
            </button>
            <Modal visible={visible} setVisible={setVisible} title="Porque vejo esta vaga?" size="lg">
                {!comparison && (
                    <div role="status" className="flex items-center gap-3">
                        <Loader size="sm" />
                        <span>Comparando a vaga com o seu currículo...</span>
                    </div>
                )}
                {comparison && (
                    <div className="space-y-5 text-sm leading-relaxed">
                        <p>
                            Lemos o texto desta vaga e encontramos nele as habilidades abaixo. A vaga chegou até você porque o seu currículo tem
                            habilidades que ela pede.
                        </p>
                        <div>
                            <h6 className="mb-2 flex items-center gap-2 font-semibold">
                                <IconCircleCheck className="h-4 w-4 text-success" />
                                Habilidades da vaga que estão no seu currículo
                            </h6>
                            <SkillList
                                skills={comparison.commonSkills}
                                empty="Nenhuma habilidade desta vaga está no seu currículo agora: ele pode ter mudado depois que a vaga foi publicada."
                                className="bg-success-light text-success"
                            />
                        </div>
                        <div>
                            <h6 className="mb-2 flex items-center gap-2 font-semibold">
                                <IconXCircle className="h-4 w-4 text-danger" />
                                Habilidades da vaga que não estão no seu currículo
                            </h6>
                            <SkillList
                                skills={comparison.missingSkills}
                                empty="O seu currículo tem todas as habilidades que encontramos nesta vaga."
                                className="bg-danger-light text-danger"
                            />
                        </div>
                        <p className="text-gray-600 dark:text-gray-400">
                            Se você tem alguma das habilidades que faltam, inclua-a no seu currículo: assim mais vagas como esta chegam até você.
                        </p>
                    </div>
                )}
            </Modal>
        </>
    );
};
