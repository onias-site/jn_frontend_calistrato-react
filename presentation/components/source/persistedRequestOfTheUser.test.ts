jest.mock('pubsub-js', () => ({ publish: jest.fn() }));

import JnAjax from '@/app/JnAjax';

const API = 'http://localhost:8081';

const fakeStorage = () => {
    const items = new Map<string, string>();
    return {
        get length() {
            return items.size;
        },
        key: (index: number) => [...items.keys()][index],
        getItem: (key: string) => (items.has(key) ? items.get(key) : null),
        removeItem: (key: string) => items.delete(key),
        setItem: (key: string, value: string) => items.set(key, value),
    };
};

describe('JnAjax.doAPersistedRequestOfTheUser', () => {
    let requests: any[];
    let received: any[];
    let email: string;

    const load = (uri: string) => {
        const callbacks: any = { getLogin: () => (email ? { email, sessionToken: 'S' } : {}) };
        callbacks[200] = (body: any) => received.push(body);
        JnAjax.doAPersistedRequestOfTheUser(uri, callbacks, API);
    };

    beforeEach(() => {
        requests = [];
        received = [];
        email = 'a@teste.com';
        Object.defineProperty(global, 'localStorage', { value: fakeStorage(), configurable: true, writable: true });
        Object.defineProperty(global, 'sessionStorage', { value: fakeStorage(), configurable: true, writable: true });
        (JnAjax as any).doAnAjaxRequest = (uri: string, callbacks: any) => requests.push({ uri, callbacks });
        jest.spyOn(JnAjax, 'getLogin').mockImplementation(() => (email ? { email, sessionToken: 'S' } : {}));
    });

    afterEach(() => jest.restoreAllMocks());

    it('vai ao backend só na primeira vez; depois responde do localStorage', () => {
        load('resume/{email}/rankings');
        requests[0].callbacks[200]({ views: [1] }, 200);
        load('resume/{email}/rankings');

        expect(requests).toHaveLength(1);
        expect(received).toEqual([{ views: [1] }, { views: [1] }]);
    });

    it('cada usuário tem a sua resposta', () => {
        load('resume/{email}/rankings');
        requests[0].callbacks[200]({ views: [1] }, 200);
        email = 'b@teste.com';
        load('resume/{email}/rankings');

        expect(requests).toHaveLength(2);
    });

    it('a resposta vence em 1 hora', () => {
        load('resume/{email}/rankings');
        requests[0].callbacks[200]({ views: [1] }, 200);
        const now = new Date().getTime();
        jest.spyOn(Date.prototype, 'getTime').mockReturnValue(now + JnAjax.PERSISTED_REQUEST_ONE_HOUR + 1);

        load('resume/{email}/rankings');

        expect(requests).toHaveLength(2);
    });

    it('não guarda erro nem nada sem login', () => {
        load('resume/{email}/rankings');
        load('resume/{email}/rankings');
        email = '';
        load('resume/{email}/rankings');

        expect(requests).toHaveLength(3);
    });

    it('o forget descarta só aquela leitura do usuário', () => {
        load('resume/{email}/rankings');
        requests[0].callbacks[200]({ views: [1] }, 200);
        load('resume/{email}/rankings/skills-difference?key=x');
        requests[1].callbacks[200]({ inBothResumes: [] }, 200);

        JnAjax.forgetPersistedRequestOfTheUser('resume/{email}/rankings', API);
        load('resume/{email}/rankings');
        load('resume/{email}/rankings/skills-difference?key=x');

        expect(requests.map((request) => request.uri)).toEqual(['resume/{email}/rankings', 'resume/{email}/rankings/skills-difference?key=x', 'resume/{email}/rankings']);
    });

    it('a saída descarta as respostas do usuário e mantém as públicas', () => {
        load('resume/{email}/rankings');
        requests[0].callbacks[200]({ views: [1] }, 200);
        const publicCallbacks: any = {};
        publicCallbacks[200] = () => {};
        JnAjax.doAPersistedRequest('statistics/curiosities', publicCallbacks, API);
        requests[1].callbacks[200]({ total: 1 }, 200);

        JnAjax.removeLogin();
        load('resume/{email}/rankings');
        JnAjax.doAPersistedRequest('statistics/curiosities', publicCallbacks, API);

        expect(requests).toHaveLength(3);
        expect(requests[2].uri).toBe('resume/{email}/rankings');
    });
});
