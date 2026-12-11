'use client';
import React, { useState } from 'react';
import { Select } from '@mantine/core';
import PubSub from 'pubsub-js';
import JnAjax from '@/app/JnAjax';
import { Modal } from '@/presentation/components/source/Modal';
import { ConfirmModal } from '@/presentation/components/source/ConfirmModal';

const API = 'http://localhost:8081';

/** Os motivos da denúncia, como a API os recebe (type) e como o usuário os lê. */
const REASONS = [
    { value: 'expiredJob', label: 'Vaga expirada (mais de 24 horas de idade)' },
    { value: 'invalidLink', label: 'Link inválido' },
];

/**
 * O link "denunciar vaga" de uma vaga da aba Posts de Minhas vagas (desde 2026-12-10), só nas vagas cujo contato é um
 * link: abre um modal com o motivo; "Confirmar denuncia" pede a confirmação (uma denúncia que o suporte achar falsa deixa o
 * usuário um mês sem denunciar) e envia a denúncia, que vira um chamado do bot de suporte.
 */
export const ReportJobPosting = ({ postId }: { postId: string }) => {
    const [opened, setOpened] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const [sending, setSending] = useState(false);
    const [type, setType] = useState<string | null>(null);

    const warn = (summary: string, detail: string) => PubSub.publish('showMessage', { summary, detail, severity: 'warn' });

    const send = () => {
        setSending(true);
        const callbacks: any = {};
        callbacks['afterHttpRequest'] = () => setSending(false);
        callbacks[200] = () => {
            PubSub.publish('showMessage', { summary: 'Denúncia enviada', detail: 'O nosso time de suporte vai verificar a vaga.' });
            setType(null);
            setOpened(false);
        };
        callbacks[404] = () => warn('Vaga não encontrada', 'Esta vaga não existe mais.');
        callbacks[422] = () => warn('Denúncia não aceita', 'Só as vagas cujo contato é um link podem ser denunciadas.');
        callbacks[429] = () => warn('Denúncia bloqueada', 'Uma denúncia sua foi considerada falsa pelo suporte: você fica sem fazer denúncias até o fim deste mês.');
        callbacks[401] = () => {
            JnAjax.setNotLoading()();
            warn('Você não está logado', 'Entre para denunciar uma vaga.');
        };
        callbacks['onUnexpectedHttpStatus'] = () => warn('Não foi possível enviar', 'Tente de novo em alguns instantes.');
        JnAjax.doAnAjaxRequest('resume/{email}/job-postings/report', callbacks, 'POST', { postId, type }, {}, API);
    };

    return (
        <>
            <button type="button" className="text-sm font-semibold text-danger underline hover:no-underline" onClick={() => setOpened(true)}>
                denunciar vaga
            </button>
            <Modal visible={opened} setVisible={setOpened} title="Denunciar vaga" size="md">
                <div className="space-y-4 text-sm">
                    <Select label="Motivo da denúncia" placeholder="Escolha o motivo" data={REASONS} value={type} onChange={setType} allowDeselect={false} comboboxProps={{ zIndex: 400 }} />
                    <div className="flex justify-end">
                        <button type="button" className="btn btn-danger" disabled={!type || sending} onClick={() => setConfirming(true)}>
                            Confirmar denuncia
                        </button>
                    </div>
                </div>
            </Modal>
            <ConfirmModal
                visible={confirming}
                onHide={() => setConfirming(false)}
                header="Confirme a denúncia"
                danger
                acceptLabel="Confirmar denuncia"
                rejectLabel="Voltar"
                accept={send}
                zIndex={400}
                message={
                    <p>
                        O nosso time de suporte vai verificar a vaga. Se a denúncia for constatada como <b>falsa</b>, você ficará{' '}
                        <b>um mês sem direito a fazer novas denúncias</b>.
                    </p>
                }
            />
        </>
    );
};
