'use client';
import React from 'react';
import { Tabs } from '@mantine/core';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { PositionsOfTheResume } from './PositionsOfTheResume';
import { JobPostingsOfTheResume } from './JobPostingsOfTheResume';
import { MyPositionsTab, tabOf } from './resumeJobPostingsData';

/**
 * As abas de "Meus dados → Minhas vagas" (desde 2026-12-01), escolhidas pelo parâmetro "tab" do endereço:
 * "?tab=positions" (ou nenhum) mostra as vagas compatíveis com o currículo; "?tab=posts", as vagas publicadas nesta
 * semana para o currículo. Trocar de aba troca o endereço, sem recarregar a tela, e cada aba só carrega quando aberta.
 */
export const MyPositionsTabs = () => {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const tab = tabOf(searchParams.get('tab'));

    const changeTab = (value: string | null) => {
        const chosen: MyPositionsTab = tabOf(value);
        const parameters = new URLSearchParams(searchParams.toString());
        parameters.set('tab', chosen);
        router.replace(`${pathname}?${parameters.toString()}`, { scroll: false });
    };

    return (
        <Tabs value={tab} onChange={changeTab} keepMounted={false} className="mt-6">
            {/* numa tela estreita as abas rolam na horizontal em vez de quebrar o nome em duas linhas */}
            <Tabs.List className="mb-5 flex-nowrap overflow-x-auto">
                <Tabs.Tab value="positions" className="whitespace-nowrap font-semibold">
                    Vagas compatíveis
                </Tabs.Tab>
                <Tabs.Tab value="posts" className="whitespace-nowrap font-semibold">
                    Vagas publicadas na semana
                </Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="positions">
                <PositionsOfTheResume />
            </Tabs.Panel>
            <Tabs.Panel value="posts">
                <JobPostingsOfTheResume />
            </Tabs.Panel>
        </Tabs>
    );
};
