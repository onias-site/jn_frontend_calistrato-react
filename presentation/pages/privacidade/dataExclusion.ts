import JnAjax from '@/app/JnAjax';

/**
 * Textos e utilidades da exclusão de dados (desde 2026-12-14): o link da página /privacidade e a tela de confirmação
 * /privacidade/exclusao-de-dados. Os textos seguem o idioma do back end (JnLanguage); o que não tem texto próprio recebe o
 * inglês, como a política de privacidade.
 */
export type DataExclusionTexts = {
    link: string;
    askTitle: string;
    askLogged: (email: string) => string;
    askNotLogged: string;
    emailPlaceholder: string;
    send: string;
    sending: string;
    cancel: string;
    invalidEmail: string;
    requested: string;
    requestedDetail: (email: string) => string;
    failed: string;
    confirmTitle: string;
    confirmIntro: string;
    tokenPlaceholder: string;
    confirm: string;
    confirming: string;
    confirmQuestion: (email: string) => string;
    yesExclude: string;
    no: string;
    tokenMissing: string;
    notFound: string;
    alreadyConfirmed: string;
    confirmed: (email: string) => string;
    askAgain: string;
};

const PORTUGUESE: DataExclusionTexts = {
    link: 'Solicitar a exclusão dos meus dados',
    askTitle: 'Exclusão dos meus dados',
    askLogged: (email) => `Enviaremos para ${email} um e-mail com um token. Informe-o na tela seguinte para confirmar a exclusão dos dados deste e-mail.`,
    askNotLogged: 'Informe o e-mail cujos dados devem ser excluídos. Enviaremos para ele um token, que você informará na tela seguinte para confirmar a exclusão.',
    emailPlaceholder: 'seu@email.com',
    send: 'Enviar o token',
    sending: 'Enviando...',
    cancel: 'Cancelar',
    invalidEmail: 'Informe um e-mail válido.',
    requested: 'Token enviado!',
    requestedDetail: (email) => `Procure em ${email} o e-mail com o token e informe-o nesta tela.`,
    failed: 'Não foi possível concluir agora. Tente de novo em alguns instantes.',
    confirmTitle: 'Confirmar a exclusão dos meus dados',
    confirmIntro: 'Informe o token que enviamos por e-mail. Confirmada a exclusão, os dados deste e-mail são apagados e nenhum outro e-mail é enviado a ele.',
    tokenPlaceholder: 'Token recebido por e-mail',
    confirm: 'Confirmar a exclusão',
    confirming: 'Confirmando...',
    confirmQuestion: (email) => `Os dados de ${email} serão excluídos e nenhum outro e-mail será enviado a ele. Deseja continuar?`,
    yesExclude: 'Sim, excluir',
    no: 'Não',
    tokenMissing: 'Informe o token recebido por e-mail.',
    notFound: 'Token incorreto ou expirado. Confira o token ou solicite a exclusão de novo.',
    alreadyConfirmed: 'Esta exclusão já foi confirmada.',
    confirmed: (email) => `Exclusão confirmada: os dados de ${email} estão sendo excluídos.`,
    askAgain: 'Solicitar um novo token',
};

const ENGLISH: DataExclusionTexts = {
    link: 'Ask for the exclusion of my data',
    askTitle: 'Exclusion of my data',
    askLogged: (email) => `We will send ${email} an e-mail with a token. Type it in the next screen to confirm the exclusion of the data of this e-mail.`,
    askNotLogged: 'Type the e-mail whose data must be excluded. We will send it a token, which you will type in the next screen to confirm the exclusion.',
    emailPlaceholder: 'your@email.com',
    send: 'Send the token',
    sending: 'Sending...',
    cancel: 'Cancel',
    invalidEmail: 'Type a valid e-mail.',
    requested: 'Token sent!',
    requestedDetail: (email) => `Look in ${email} for the e-mail with the token and type it in this screen.`,
    failed: 'It could not be done now. Try again in a few moments.',
    confirmTitle: 'Confirm the exclusion of my data',
    confirmIntro: 'Type the token we sent by e-mail. Once the exclusion is confirmed, the data of this e-mail are deleted and no other e-mail is sent to it.',
    tokenPlaceholder: 'Token received by e-mail',
    confirm: 'Confirm the exclusion',
    confirming: 'Confirming...',
    confirmQuestion: (email) => `The data of ${email} will be excluded and no other e-mail will be sent to it. Do you want to go on?`,
    yesExclude: 'Yes, exclude',
    no: 'No',
    tokenMissing: 'Type the token received by e-mail.',
    notFound: 'Wrong or expired token. Check the token or ask for the exclusion again.',
    alreadyConfirmed: 'This exclusion was already confirmed.',
    confirmed: (email) => `Exclusion confirmed: the data of ${email} are being excluded.`,
    askAgain: 'Ask for a new token',
};

// idioma do cookie do front -> JnLanguage do back end; sem cookie vale o locale do tema ('br')
const BACKEND_LANGUAGES: Record<string, string> = { br: 'portuguese', en: 'english', es: 'spanish' };

export const toBackendLanguage = (frontLanguage?: string): string => BACKEND_LANGUAGES[frontLanguage || 'br'] || 'english';

export const dataExclusionTexts = (backendLanguage: string): DataExclusionTexts => (backendLanguage == 'portuguese' ? PORTUGUESE : ENGLISH);

/** O e-mail do login; vazio sem sessão. */
export const loggedEmail = (): string => {
    const login: any = JnAjax.getLogin() || {};
    return login.sessionToken && login.email ? login.email : '';
};

export const isValidEmail = (email: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

/** O endereço da tela de confirmação, com o e-mail que recebeu o token. */
export const confirmationPath = (email: string): string => `/privacidade/exclusao-de-dados?email=${encodeURIComponent(email.trim())}`;

/**
 * Callbacks das rotas públicas da exclusão de dados (POST /data-exclusion/{email} e .../confirmation, API js): sem os
 * cabeçalhos da sessão e sem o 401, porque quem pede pode não ter login. O e-mail vai cru no caminho, como no Fale
 * Conosco: o filtro do back end lê o caminho sem decodificar o %40.
 */
export const publicCallbacks = (setSending: (sending: boolean) => void): any => ({
    withoutSession: true,
    getLogin: () => ({}),
    setLoading: () => setSending(true),
    setNotLoading: () => setSending(false),
});
