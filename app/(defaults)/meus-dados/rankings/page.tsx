import { ResumeRankings } from '@/presentation/pages/meu-curriculo/rankings/ResumeRankings';
import { Metadata } from 'next';
import PageTitle from '@/presentation/layouts/page-title';
import React from 'react';

export const metadata: Metadata = {
    title: 'Rankings',
};

const Rankings = () => {
    return (
        <div>
            <PageTitle>Rankings</PageTitle>
            <ResumeRankings />
        </div>
    );
};

export default Rankings;
