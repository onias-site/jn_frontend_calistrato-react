const showModal = jest.fn();
let hasLogin = false;

jest.mock('@/presentation/auth/ModalLogin', () => ({
    ModalLoginStore: { getState: () => ({ showModal }) },
}));
jest.mock('@/app/JnAjax', () => ({
    __esModule: true,
    default: { hasLogin: () => hasLogin },
}));

import { openModalFromUrl } from './ModalFromUrlParameter';

describe('parâmetro "modal" do endereço', () => {
    beforeEach(() => {
        showModal.mockClear();
        hasLogin = false;
    });

    it('?modal=login sem login: abre o modal de login', () => {
        expect(openModalFromUrl('?modal=login')).toBe(true);
        expect(showModal).toHaveBeenCalledWith('RequestEmail', 'Entrar no sistema', null);
    });

    it('maiúsculas e espaços não importam', () => {
        expect(openModalFromUrl('?modal=%20LOGIN%20')).toBe(true);
        expect(showModal).toHaveBeenCalledTimes(1);
    });

    it('já logado: não abre o modal de login', () => {
        hasLogin = true;
        openModalFromUrl('?modal=login');
        expect(showModal).not.toHaveBeenCalled();
    });

    it('modal desconhecido ou sem parâmetro: nada abre', () => {
        expect(openModalFromUrl('?modal=xyz')).toBe(false);
        expect(openModalFromUrl('?outro=login')).toBe(false);
        expect(openModalFromUrl('')).toBe(false);
        expect(showModal).not.toHaveBeenCalled();
    });
});
