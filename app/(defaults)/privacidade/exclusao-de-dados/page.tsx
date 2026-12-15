import { DataExclusionConfirmation } from '@/presentation/pages/privacidade/DataExclusionConfirmation';
import { Metadata } from 'next';
import React, { Suspense } from 'react';

export const metadata: Metadata = {
    title: 'Exclusão de dados',
};

// a tela lê o parâmetro "email" do endereço (useSearchParams), que o Next exige dentro de um Suspense
const ExclusaoDeDados = () => (
    <Suspense>
        <DataExclusionConfirmation />
    </Suspense>
);

export default ExclusaoDeDados;
