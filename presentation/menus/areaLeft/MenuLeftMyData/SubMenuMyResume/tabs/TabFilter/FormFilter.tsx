'use client';

import React from 'react';
import { create } from 'zustand';
import RegioesComponent from './RegioesComponent';
import { IntegerFieldComponent } from '@/presentation/components/source/IntegerFieldComponent';
import { CheckBoxComponent } from '@/presentation/components/source/CheckBoxComponent';

export interface TabOptionsProps {}

export interface ITabOptionsStore {
    temporallyJobTime: number;
    disponibility: number;
    experience: number | string;
    travel: boolean;
    pcd: boolean;

    setTemporallyJobTime: (temporallyJobTime: number) => void;
    setDisponibility: (disponibility: number) => void;
    setExperience: (experience: number | string) => void;
    setTravel: (travel: boolean) => void;
    setPcd: (pcd: boolean) => void;
    loadFromSavedResume: (resume: any) => void;
    onMoveOnFowardTabs: () => string[];
    getPendingRequirements: () => string[];
}

// mesmas regras de VisEntityResume.Fields no backend: inteiros sem sinal, com o 0 marcado pelo checkbox; o campo apagado
// ('') ou com 0 digitado ('0') está fora da faixa (IntegerFieldComponent)
const maxExperience = 70;
const maxDisponibility = 30;
const maxTemporallyJobTime = 12;
const isOutOfRange = (value: any, maxValue: number) => {
    if (value === '' || value === '0') return true;
    const number = Number(value);
    return !Number.isInteger(number) || number < 0 || number > maxValue;
};

export const TabOptionsStore = create<ITabOptionsStore>((set, get) => ({
    temporallyJobTime: 0,
    disponibility: 0,
    // o "primeiro emprego" nasce desmarcado e o campo vazio: a pessoa tem de informar os anos de experiência (1 ou mais)
    // ou marcar a opção
    experience: '',
    travel: false,
    pcd: false,
    // o backend grava o ano em que a experiência começou (VisJsonTransformerExperienceStartYear): a tela mostra os anos
    loadFromSavedResume: (resume: any) => {
        const currentYear = new Date().getFullYear();
        const experienceStartYear = Number(resume.experience) || currentYear;
        set({
            experience: Math.max(0, currentYear - experienceStartYear),
            disponibility: resume.disponibility || 0,
            temporallyJobTime: resume.temporallyJobTime || 0,
            travel: !!resume.travel,
            pcd: !!resume.pcd,
        });
    },
    onMoveOnFowardTabs: () => get().getPendingRequirements(),
    // sem efeitos colaterais: é chamado a cada renderização para habilitar ou não o botão de avançar
    getPendingRequirements: () => {
        const { experience, disponibility, temporallyJobTime } = get();
        const errors: string[] = [];
        isOutOfRange(experience, maxExperience) && errors.push(`Os anos de experiência devem estar entre 1 e ${maxExperience}`);
        isOutOfRange(disponibility, maxDisponibility) && errors.push(`Os dias para engajar em um novo emprego devem estar entre 1 e ${maxDisponibility}`);
        isOutOfRange(temporallyJobTime, maxTemporallyJobTime) && errors.push(`A duração mínima do emprego temporário deve estar entre 1 e ${maxTemporallyJobTime} meses`);
        return errors;
    },
    setPcd: (pcd: any) => set({ pcd }),
    setTravel: (travel: any) => set({ travel }),
    setExperience: (experience: number | string) => set({ experience }),
    setDisponibility: (disponibility: number) => set({ disponibility }),
    setTemporallyJobTime: (temporallyJobTime: number) => set({ temporallyJobTime }),
}));

export const TabOptions: React.FC<TabOptionsProps> = ({}) => {
    const { travel, temporallyJobTime, disponibility, experience, pcd, setTravel, setPcd, setExperience, setDisponibility, setTemporallyJobTime } = TabOptionsStore((state: ITabOptionsStore) => ({
        ...state,
    }));
    return (
        <div>
            {/* a lista só aparece com o home office desmarcado, então os nomes das regiões vêm limpos, sem o prefixo "aceito trabalhar..." */}
            <RegioesComponent labelOutrasRegioes="" labelTodasAsRegioes="Qualquer estado / cidade" labelHomeOffice="Aceito somente vagas home office" />
            {/* um checkbox por linha, como os de baixo (IntegerFieldComponent): todos os checkboxes ficam na mesma coluna,
                e a coluna da direita fica só com os campos numéricos */}
            <CheckBoxComponent
                explanation="Caso esta opção estiver marcada, seu perfil estará à disposição de todos os recrutadores que tiverem vagas que buscam por perfis de pessoas com deficiência (PCD)."
                checkBoxLabel="Possuo necessidades especiais (PCD)"
                setValue={setPcd}
                value={pcd}
            />
            <CheckBoxComponent
                explanation="Caso esta opção estiver marcada, seu perfil estará à disposição de todos os recrutadores que tiverem vagas que buscam por perfis de pessoas que estão disponíveis para viagens nacionais ou internacionais."
                checkBoxLabel="Tenho disponibilidade para viagens nacionais ou internacionais"
                setValue={setTravel}
                value={travel}
            />
            <IntegerFieldComponent
                explanation="Caso esta opção estiver marcada, seu perfil ficará limitado apenas às vagas de estágio / trainee. Caso esta opção não estiver marcada, você deverá informar no campo de texto que será mostrado, quantos anos de experiência comprovada você tem na area de atuação onde está buscando oportunidade."
                checkBoxLabel="Estou pleiteando meu primeiro emprego nesta área"
                textFieldLabel="Anos de experiência"
                setValue={setExperience}
                value={experience}
                minValue={1}
                maxValue={maxExperience}
            />
            <IntegerFieldComponent
                explanation="Caso esta opção estiver marcada, seu perfil estará à disposição de todas as vagas onde o recrutador tem urgência em contratar. Caso esta opção não estiver marcada, você deverá informar no campo de texto que será mostrado, de quantos dias você precisará para sair do seu emprego atual para a nova oportunidade, caso o seu perfil  for aprovado para alguma oportunidade."
                checkBoxLabel="Tenho disponibilidade imediata para engajar em um novo emprego"
                textFieldLabel="Dias necessários para engajar em um novo emprego"
                setValue={setDisponibility}
                value={disponibility}
                defaultValue={7}
                minValue={1}
                maxValue={maxDisponibility}
            />
            <IntegerFieldComponent
                explanation="Caso esta opção estiver marcada, seu perfil ficará limitado apenas às vagas de prazo indeterminado (Contratos ou intenções de empregabilidade superiores a 12 meses). Caso esta opção não estiver marcada, você deverá informar no campo de texto que será mostrado, de quantos meses no mínimo, uma oportunidade de emprego te é interessante."
                textFieldLabel="Total mínimo de duração (em meses) do emprego temporário que eu aceitaria"
                checkBoxLabel="Não aceito empregos temporários"
                setValue={setTemporallyJobTime}
                value={temporallyJobTime}
                defaultValue={1}
                maxValue={maxTemporallyJobTime}
            />
        </div>
    );
};
