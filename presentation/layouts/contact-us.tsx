'use client';
import React, { useEffect, useRef, useState } from 'react';
import PubSub from 'pubsub-js';
import JnAjax from '@/app/JnAjax';
import { CONTACT_US_TYPES, DESCRIPTION_LENGTH, TITLE_LENGTH, contactUsProblem } from './contactUsTypes';
import { getLastStackTrace, listenToUnhandledErrors } from './lastStackTrace';
import { ConfirmModal } from '@/presentation/components/source/ConfirmModal';
import { TicketKind, getContactUsQuotaGroup, getTicketConfirmMessage, getTicketQuotaBlockMessage, recordTicketQuota } from '@/presentation/components/ticket-quota/ticketDailyQuota';

/** O e-mail do login; vazio sem sessão. Desde 2026-11-11 nenhum ticket, de nenhum tipo, é aberto sem login. */
const loggedEmail = (): string => {
    const login: any = JnAjax.getLogin() || {};
    return login.sessionToken && login.email ? login.email : '';
};

/**
 * O "Fale Conosco": painel flutuante presente em todas as páginas do layout padrão, no canto inferior direito, logo acima
 * do botão de voltar ao topo, só para quem está logado (até 2026-12-14, sem login o botão abria o modal de login e, depois
 * dele, o formulário). O botão abre o formulário (tipo, título e mensagem); o X, o Cancelar e a tecla Esc o limpam e
 * fecham. O Enviar grava o ticket (POST /contact-us/{email}, API js, com a sessão) com o último stack trace
 * de JavaScript da aba; o usuário recebe um e-mail e o suporte, o ticket no bot.
 */
// a confirmação do envio fica acima do painel do Fale Conosco (300)
const CONTACT_US_CONFIRMATION_Z_INDEX = 350;

const ContactUs = () => {
    const [open, setOpen] = useState(false);
    const [email, setEmail] = useState('');
    const [contactType, setContactType] = useState('');
    const [subject, setSubject] = useState('');
    const [text, setText] = useState('');
    const [problem, setProblem] = useState('');
    const [sending, setSending] = useState(false);
    const [confirming, setConfirming] = useState(false);
    // quando o diálogo de confirmação fechou: o mesmo Esc que o fecha não pode fechar o painel (R06-1)
    const confirmationClosedAt = useRef(0);
    const confirmingRef = useRef(false);
    confirmingRef.current = confirming;
    const hideConfirmation = () => {
        confirmationClosedAt.current = Date.now();
        setConfirming(false);
    };

    useEffect(listenToUnhandledErrors, []);

    // sem login o "Fale Conosco" nunca aparece (desde 2026-12-14): acompanha a entrada e a saída nesta aba e nas outras
    const [logged, setLogged] = useState(false);
    useEffect(() => {
        // quem sai com o formulário aberto não o encontra aberto ao entrar de novo
        const readTheLogin = () => {
            const isLogged = !!loggedEmail();
            setLogged(isLogged);
            isLogged || setOpen(false);
        };
        readTheLogin();
        const token = PubSub.subscribe(JnAjax.LOGIN_CHANGED, readTheLogin);
        const logoutToken = PubSub.subscribe('logout', readTheLogin);
        const stopListening = JnAjax.onLoginChangedInAnotherTab(readTheLogin);
        return () => {
            PubSub.unsubscribe(token);
            PubSub.unsubscribe(logoutToken);
            stopListening();
        };
    }, []);

    const openTheForm = () => {
        const email = loggedEmail();
        // sem sessão: pede o login e, quando ele termina, abre o formulário
        if (!email) return PubSub.publish('httpStatus401', openTheForm);
        setEmail(email);
        setOpen(true);
    };

    const clearAndClose = () => {
        setContactType('');
        setSubject('');
        setText('');
        setProblem('');
        setOpen(false);
    };

    // o Esc faz o mesmo que o X: limpa e fecha; com o diálogo de confirmação aberto, o Esc só fecha o diálogo. Até
    // 2026-11-10 o ouvinte saía enquanto o diálogo estava aberto e voltava antes de o mesmo Esc chegar ao window, que
    // então fechava o painel e apagava o que foi digitado (R06-1): agora ele fica e ignora o Esc do diálogo
    useEffect(() => {
        if (!open) return;
        const closeOnEsc = (e: KeyboardEvent) => {
            if (e.key != 'Escape') return;
            if (confirmingRef.current) return;
            if (Date.now() - confirmationClosedAt.current < 500) return;
            clearAndClose();
        };
        window.addEventListener('keydown', closeOnEsc);
        return () => window.removeEventListener('keydown', closeOnEsc);
    }, [open]);

    const send = (e: React.FormEvent) => {
        e.preventDefault();
        const found = contactUsProblem(email, contactType, subject, text);
        setProblem(found);
        if (found) return;

        // a cota do tipo já gasta neste navegador nas últimas 24 horas: nem vai ao backend
        const quotaGroup = getContactUsQuotaGroup(contactType);
        const quotaBlock = quotaGroup && getTicketQuotaBlockMessage(email, quotaGroup);
        if (quotaBlock) return setProblem(quotaBlock);

        // todo envio pede confirmação: o da cota avisa do limite diário, o do bug só confirma
        setConfirming(true);
    };

    const sendConfirmed = () => {
        const quotaGroup = getContactUsQuotaGroup(contactType);
        const callbacks: any = {};
        callbacks['setLoading'] = () => setSending(true);
        callbacks['setNotLoading'] = () => setSending(false);
        // a sessão vence enquanto o formulário está aberto: depois do novo login, o mesmo envio é refeito
        callbacks['retryAfterAuthentication'] = sendConfirmed;
        callbacks[200] = () => {
            if (quotaGroup) recordTicketQuota(email, quotaGroup);
            PubSub.publish('showMessage', { summary: 'Mensagem enviada!', detail: `Enviamos para ${email.trim()} um e-mail com os detalhes; o ticket está em análise.` });
            clearAndClose();
        };
        callbacks[403] = () => setProblem('O suporte não está aceitando novas mensagens deste e-mail.');
        // o 429 chega quando a cota foi gasta por outro navegador ou sem a marca do localStorage
        const quotaReachedMessages: Record<string, string> = {
            clarifyDoubts: 'Você já enviou uma dúvida nas últimas 24 horas. Aguarde a resposta ou envie outra quando completar 24 horas do envio anterior.',
            makeCriticism: 'Você já enviou uma crítica nas últimas 24 horas. Uma nova poderá ser enviada quando completar 24 horas do envio anterior.',
            sharedTickets:
                'Você já abriu um ticket nas últimas 24 horas (fale conosco, sugestão de habilidade ou ajuste de hierarquia). Um novo poderá ser aberto quando completar 24 horas do envio anterior; bugs podem ser reportados a qualquer momento.',
        };
        callbacks[429] = () => setProblem(quotaReachedMessages[quotaGroup || 'sharedTickets']);
        callbacks[400] = () => setProblem('Informe um e-mail válido.');
        callbacks[422] =() => setProblem('Confira os campos: algum deles não foi aceito.');
        callbacks['onUnexpectedHttpStatus'] = () => setProblem('Não foi possível enviar agora. Tente de novo em alguns instantes.');

        const body: any = { type: contactType, title: subject.trim(), description: text.trim() };
        const stackTrace = getLastStackTrace();
        if (stackTrace) body.stackTrace = stackTrace;
        // o JnAjax põe no {email} o e-mail da sessão, cru: o filtro do back end lê o caminho sem decodificar o %40
        JnAjax.doAnAjaxRequest('contact-us/{email}', callbacks, 'POST', body, {}, 'http://localhost:8082');
    };

    if (!logged) return null;

    return (
        // acima dos modais (o Modal do Mantine fica em 200), para acompanhar também a tela aberta num modal (desde
        // 2026-11-22), e abaixo do login (400), que ele abre sem sessão
        <div className="fixed bottom-20 z-[300] ltr:right-6 rtl:left-6">
            {contactType && (
                <ConfirmModal
                    zIndex={CONTACT_US_CONFIRMATION_Z_INDEX}
                    visible={confirming}
                    onHide={hideConfirmation}
                    header="Confirmar envio"
                    message={getTicketConfirmMessage(contactType as TicketKind)}
                    acceptLabel="Sim, enviar"
                    rejectLabel="Não"
                    accept={sendConfirmed}
                />
            )}
            {open ? (
                <div className="panel w-80 max-w-[calc(100vw-3rem)] shadow-lg">
                    <div className="mb-4 flex items-center justify-between">
                        <h5 className="text-lg font-semibold">Fale Conosco</h5>
                        <button type="button" className="text-white-dark hover:text-dark" onClick={clearAndClose} title="Fechar">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                            </svg>
                        </button>
                    </div>
                    <form className="space-y-3" onSubmit={send}>
                        <div className="text-xs text-white-dark">Responderemos para {email}</div>
                        <select className="form-select" value={contactType} onChange={(e) => setContactType(e.target.value)}>
                            {/* sem opção escolhida: a vazia não aparece na lista */}
                            <option value="" disabled hidden></option>
                            {CONTACT_US_TYPES.map((type) => (
                                <option key={type.value} value={type.value}>
                                    {type.label}
                                </option>
                            ))}
                        </select>
                        <input
                            type="text"
                            className="form-input"
                            placeholder="Título da sua mensagem"
                            maxLength={TITLE_LENGTH.max}
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                        />
                        <textarea
                            className="form-textarea min-h-[120px]"
                            placeholder="Escreva aqui a sua mensagem"
                            maxLength={DESCRIPTION_LENGTH.max}
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                        />
                        {problem && <div className="text-sm text-danger">{problem}</div>}
                        <div className="flex justify-end gap-2">
                            <button type="button" className="btn btn-outline-danger" onClick={clearAndClose}>
                                Cancelar
                            </button>
                            <button type="submit" className="btn btn-primary" disabled={sending}>
                                {sending ? 'Enviando...' : 'Enviar'}
                            </button>
                        </div>
                    </form>
                </div>
            ) : (
                <button type="button" className="btn btn-primary rounded-full shadow-lg" onClick={openTheForm}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="ltr:mr-2 rtl:ml-2">
                        <path
                            d="M21 12c0 4.418-4.03 8-9 8a9.9 9.9 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinejoin="round"
                        />
                    </svg>
                    Fale Conosco
                </button>
            )}
        </div>
    );
};

export default ContactUs;
