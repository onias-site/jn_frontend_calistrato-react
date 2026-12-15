'use client';
import JnAjax from '@/app/JnAjax';
import { Modal } from '@/presentation/components/source/Modal';
import { notify } from '@/presentation/components/source/notify';
import { TextInput } from '@mantine/core';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import { confirmationPath, dataExclusionTexts, isValidEmail, loggedEmail, publicCallbacks } from './dataExclusion';

/**
 * O link "Solicitar a exclusão dos meus dados" da página /privacidade (desde 2026-12-14). Logado, o modal só confirma o
 * envio para o e-mail da sessão; sem login, pede o e-mail. O envio (POST /data-exclusion/{email}, API js, público) grava o
 * pedido, que manda por e-mail o token; depois a tela de confirmação abre com o e-mail no endereço.
 */
export const DataExclusionRequest = ({ language }: { language: string }) => {
    const texts = dataExclusionTexts(language);
    const router = useRouter();
    const [visible, setVisible] = useState(false);
    const [logged, setLogged] = useState('');
    const [email, setEmail] = useState('');
    const [problem, setProblem] = useState('');
    const [sending, setSending] = useState(false);

    const open = () => {
        const emailOfTheSession = loggedEmail();
        setLogged(emailOfTheSession);
        setEmail(emailOfTheSession);
        setProblem('');
        setVisible(true);
    };

    const send = (e: React.FormEvent) => {
        e.preventDefault();
        const typed = email.trim();
        if (!isValidEmail(typed)) return setProblem(texts.invalidEmail);
        const callbacks = publicCallbacks(setSending);
        callbacks[200] = () => {
            notify({ summary: texts.requested, detail: texts.requestedDetail(typed) });
            setVisible(false);
            router.push(confirmationPath(typed));
        };
        callbacks[400] = () => setProblem(texts.invalidEmail);
        callbacks[422] = () => setProblem(texts.invalidEmail);
        callbacks['onUnexpectedHttpStatus'] = () => setProblem(texts.failed);
        JnAjax.doAnAjaxRequest(`data-exclusion/${typed}`, callbacks, 'POST', { language }, {}, 'http://localhost:8082');
    };

    return (
        <>
            <div className="pt-6">
                <button type="button" className="text-danger underline hover:no-underline" onClick={open}>
                    {texts.link}
                </button>
            </div>
            <Modal visible={visible} setVisible={setVisible} title={texts.askTitle} size="md">
                <form className="space-y-4" onSubmit={send}>
                    <p>{logged ? texts.askLogged(logged) : texts.askNotLogged}</p>
                    {!logged && <TextInput type="email" placeholder={texts.emailPlaceholder} value={email} onChange={(e) => setEmail(e.currentTarget.value)} maxLength={100} data-autofocus />}
                    {problem && <div className="text-sm text-danger">{problem}</div>}
                    <div className="flex justify-end gap-2">
                        <button type="button" className="btn btn-outline-dark" onClick={() => setVisible(false)}>
                            {texts.cancel}
                        </button>
                        <button type="submit" className="btn btn-primary" disabled={sending}>
                            {sending ? texts.sending : texts.send}
                        </button>
                    </div>
                </form>
            </Modal>
        </>
    );
};
