import { MyPositionsTabs } from '@/presentation/pages/meus-dados/vagas/MyPositionsTabs';
import { Metadata } from 'next';
import PageTitle from '@/presentation/layouts/page-title';
import React, { Suspense } from 'react';

export const metadata: Metadata = {
    title: 'Minhas vagas',
};

const MinhasVagas = () => {
    return (
        <div>
            <PageTitle>Minhas vagas</PageTitle>
            {/* as abas leem o parâmetro "tab" do endereço (useSearchParams), que o Next exige dentro de um Suspense */}
            <Suspense>
                <MyPositionsTabs />
            </Suspense>
        </div>
    );
};

export default MinhasVagas;
