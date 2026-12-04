'use client';
import { useEffect } from 'react';
import JnAjax from '@/app/JnAjax';
import { ModalLoginStore } from '@/presentation/auth/ModalLogin';

// desde 2026-12-04 o parâmetro "modal" do endereço abre o modal correspondente ao carregar o site, por exemplo
// https://onias.site?modal=login (a home redireciona para /curriculos/buscar levando o parâmetro). Um modal novo é mais
// uma entrada deste mapa; um valor desconhecido é ignorado
const modalOpeners: Record<string, () => void> = {
    login: () => {
        if (JnAjax.hasLogin()) {
            return;
        }
        ModalLoginStore.getState().showModal('RequestEmail', 'Entrar no sistema', null);
    },
};

export const MODAL_URL_PARAMETER = 'modal';

export const openModalFromUrl = (search: string) => {
    const params = new URLSearchParams(search);
    const modalName = (params.get(MODAL_URL_PARAMETER) || '').trim().toLowerCase();
    const opener = modalOpeners[modalName];
    if (!opener) {
        return false;
    }
    opener();
    return true;
};

// tira o parâmetro do endereço depois de abrir o modal, para que um F5 ou o voltar não o abram de novo
const removeModalParameterFromUrl = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete(MODAL_URL_PARAMETER);
    window.history.replaceState(window.history.state, '', url.toString());
};

export const ModalFromUrlParameter = () => {
    useEffect(() => {
        const opened = openModalFromUrl(window.location.search);
        if (!opened) {
            return;
        }
        removeModalParameterFromUrl();
    }, []);
    return null;
};
