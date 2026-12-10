import { ResumeRankings } from '@/presentation/pages/meus-dados/rankings/ResumeRankings';
import { Metadata } from 'next';
import PageTitle from '@/presentation/layouts/page-title';
import React from 'react';

export const metadata: Metadata = {
    title: 'Rankings deste mês',
};

const Rankings = () => {
    return (
        <div>
            <PageTitle>Rankings deste mês</PageTitle>
            <ResumeRankings />
        </div>
    );
};

export default Rankings;
