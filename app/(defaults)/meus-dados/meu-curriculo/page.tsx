import { Metadata } from 'next';
import React from 'react';
import PageTitle from '@/presentation/layouts/page-title';
import SubMenuMyResume from '@/presentation/menus/areaLeft/MenuLeftMyData/SubMenuMyResume/SubMenuMyResume';

export const metadata: Metadata = {
    title: 'Meu currículo',
};

// mesma tela de "meus-dados/sobre-mim", que continua no ar, em outro endereço
const MeuCurriculo = () => {
    return (
        <div>
            <PageTitle>Meu currículo</PageTitle>
            <div className="mt-6">
                <SubMenuMyResume />
            </div>
        </div>
    );
};

export default MeuCurriculo;
