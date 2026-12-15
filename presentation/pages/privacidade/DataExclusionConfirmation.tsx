'use client';
import JnAjax from '@/app/JnAjax';
import { ConfirmModal } from '@/presentation/components/source/ConfirmModal';
import { getTranslation } from '@/i18n';
import { TextInput } from '@mantine/core';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { dataExclusionTexts, isValidEmail, loggedEmail, publicCallbacks, toBackendLanguage } from './dataExclusion';

/**
 * A tela de confirmação da exclusão de dados, /privacidade/exclusao-de-dados (desde 2026-12-14), aberta depois do pedido
 * ou pelo link do e-mail do token, com o e-mail no parâmetro "email" (sem ele, o da sessão, ou um campo para digitá-lo). O
 * usuário digita o token recebido e confirma (POST /data-exclusion/{email}/confirmation, API js, público): o pedido sai dos
 * pendentes e os dados do e-mail são excluídos. Token errado ou expirado: 404; exclusão já confirmada: 409.
 */
export const DataExclusionConfirmation = () => {
    const { i18n } = getTranslation();
    const texts = dataExclusionTexts(toBackendLanguage(i18n.language));
    const searchParams = useSearchParams();
    const [email, setEmail] = useState('');
    const [emailFromTheAddress, setEmailFromTheAddress] = useState(false);
    const [token, setToken] = useState('');
    const [problem, setProblem] = useState('');
    const [sending, setSending] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const [done, setDone] = useState('');

    useEffect(() => {
        const fromTheAddress = (searchParams.get('email') || '').trim();
        setEmailFromTheAddress(!!fromTheAddress);
        setEmail(fromTheAddress || loggedEmail());
    }, [searchParams]);

    const check = (e: React.FormEvent) => {
        e.preventDefault();
        if (!isValidEmail(email)) return setProblem(texts.invalidEmail);
        if (!token.trim()) return setProblem(texts.tokenMissing);
        setProblem('');
        setConfirming(true);
    };

    const confirm = () => {
        const typed = email.trim();
        const callbacks = publicCallbacks(setSending);
        callbacks[200] = () => setDone(texts.confirmed(typed));
        callbacks[404] = () => setProblem(texts.notFound);
        callbacks[409] = () => setProblem(texts.alreadyConfirmed);
        callbacks[400] = () => setProblem(texts.invalidEmail);
        callbacks[422] = () => setProblem(texts.tokenMissing);
        callbacks['onUnexpectedHttpStatus'] = () => setProblem(texts.failed);
        JnAjax.doAnAjaxRequest(`data-exclusion/${typed}/confirmation`, callbacks, 'POST', { token: token.trim() }, {}, 'http://localhost:8082');
    };

    if (done) {
        return (
            <div className="panel mx-auto max-w-xl space-y-4 p-6">
                <h1 className="text-2xl font-bold">{texts.confirmTitle}</h1>
                <p>{done}</p>
            </div>
        );
    }

    return (
        <div className="panel mx-auto max-w-xl space-y-4 p-6">
            <ConfirmModal
                visible={confirming}
                onHide={() => setConfirming(false)}
                header={texts.confirmTitle}
                message={texts.confirmQuestion(email.trim())}
                acceptLabel={texts.yesExclude}
                rejectLabel={texts.no}
                accept={confirm}
                danger
            />
            <h1 className="text-2xl font-bold">{texts.confirmTitle}</h1>
            <p>{texts.confirmIntro}</p>
            <form className="space-y-3" onSubmit={check}>
                <TextInput type="email" placeholder={texts.emailPlaceholder} value={email} onChange={(e) => setEmail(e.currentTarget.value)} readOnly={emailFromTheAddress} maxLength={100} />
                <TextInput placeholder={texts.tokenPlaceholder} value={token} onChange={(e) => setToken(e.currentTarget.value)} maxLength={20} autoComplete="one-time-code" data-autofocus />
                {problem && <div className="text-sm text-danger">{problem}</div>}
                <div className="flex items-center justify-between gap-2">
                    <Link href="/privacidade" className="text-primary underline hover:no-underline">
                        {texts.askAgain}
                    </Link>
                    <button type="submit" className="btn btn-danger" disabled={sending}>
                        {sending ? texts.confirming : texts.confirm}
                    </button>
                </div>
            </form>
        </div>
    );
};
