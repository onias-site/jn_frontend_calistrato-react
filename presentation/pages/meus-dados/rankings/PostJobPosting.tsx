'use client';
import React, { useState } from 'react';
import { Textarea } from '@mantine/core';
import PubSub from 'pubsub-js';
import JnAjax from '@/app/JnAjax';
import { Modal } from '@/presentation/components/source/Modal';
import { ConfirmModal } from '@/presentation/components/source/ConfirmModal';

const API = 'http://localhost:8081';

/** Os limites do texto da vaga, os mesmos do /salvarVaga do bot de suporte. */
const MIN_LENGTH = 100;
const MAX_LENGTH = 3400;

/**
 * O link "Como influenciar neste ranking?" da tela Rankings deste mês (desde 2026-12-10): abre um modal em que o usuário
 * cola o texto de uma vaga, com o link para se candidatar (obrigatório: é por ele que o suporte confere uma denúncia;
 * e-mail e WhatsApp podem vir junto, mas sozinhos não bastam). "Salvar post de vaga" pede a confirmação das regras (vaga
 * com menos de 24 horas e link verdadeiro) e grava a
 * vaga pelo mesmo endpoint do motor do /salvarVaga (POST resume/{email}/job-postings, com source=rankingsScreen e sem
 * senioridade: a vaga vale para todas). Um usuário cuja vaga o suporte achou falsa neste mês recebe 429.
 */
export const PostJobPosting = () => {
    const [opened, setOpened] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const [saving, setSaving] = useState(false);
    const [description, setDescription] = useState('');

    const length = description.trim().length;
    const validLength = length >= MIN_LENGTH && length <= MAX_LENGTH;

    const warn = (summary: string, detail: string) => PubSub.publish('showMessage', { summary, detail, severity: 'warn' });

    const save = () => {
        setSaving(true);
        const callbacks: any = {};
        callbacks['afterHttpRequest'] = () => setSaving(false);
        callbacks[200] = () => {
            PubSub.publish('showMessage', {
                summary: 'Vaga recebida',
                detail: 'Em instantes ela será gravada, junto com os currículos que mais atendem às habilidades dela.',
            });
            setDescription('');
            setOpened(false);
        };
        callbacks[400] = () => warn('Texto inválido', `O texto da vaga deve ter de ${MIN_LENGTH} a ${MAX_LENGTH} caracteres.`);
        callbacks[422] = () => warn('Sem link de contato', 'Inclua no texto o link para se candidatar à vaga. E-mail e WhatsApp podem vir junto, mas sozinhos não valem.');
        callbacks[429] = () => warn('Postagem bloqueada', 'Uma vaga sua foi denunciada e o suporte confirmou a denúncia: você fica sem postar vagas até o fim deste mês.');
        callbacks[401] = () => {
            JnAjax.setNotLoading()();
            warn('Você não está logado', 'Entre para postar uma vaga.');
        };
        callbacks['onUnexpectedHttpStatus'] = () => warn('Não foi possível salvar', 'Tente de novo em alguns instantes.');
        JnAjax.doAnAjaxRequest('resume/{email}/job-postings?source=rankingsScreen', callbacks, 'POST', { description }, {}, API);
    };

    return (
        <>
            <button type="button" className="mb-5 block font-semibold text-primary hover:underline" onClick={() => setOpened(true)}>
                Como influenciar neste ranking?
            </button>
            <Modal visible={opened} setVisible={setOpened} title="Como influenciar neste ranking?" size="lg">
                <div className="space-y-4 text-sm leading-relaxed">
                    <p>
                        Cole aqui o texto de uma vaga publicada há menos de 24 horas, com o link para se candidatar (e-mail e WhatsApp
                        podem vir junto). Ela será gravada e
                        enviada aos currículos que mais atendem às habilidades dela, que sobem no ranking dos que mais recebem vagas.
                    </p>
                    <Textarea
                        value={description}
                        onChange={(event) => setDescription(event.currentTarget.value)}
                        autosize
                        minRows={8}
                        maxRows={18}
                        placeholder="Texto da vaga, com o link para se candidatar"
                    />
                    <div className={`text-xs ${validLength || length == 0 ? 'text-white-dark' : 'text-danger'}`}>
                        {length} caracteres (de {MIN_LENGTH} a {MAX_LENGTH})
                    </div>
                    <div className="flex justify-end">
                        <button type="button" className="btn btn-primary" disabled={!validLength || saving} onClick={() => setConfirming(true)}>
                            Salvar post de vaga
                        </button>
                    </div>
                </div>
            </Modal>
            <ConfirmModal
                visible={confirming}
                onHide={() => setConfirming(false)}
                header="Confirme as regras da postagem"
                danger
                acceptLabel="Salvar post de vaga"
                rejectLabel="Voltar"
                accept={save}
                zIndex={400}
                message={
                    <>
                        <p className="mb-3">
                            A vaga postada precisa, necessariamente, ter <b>menos de 24 horas de idade</b> e o link dela precisa ser{' '}
                            <b>verdadeiro</b>.
                        </p>
                        <p>
                            Se uma dessas regras for quebrada, outro usuário que ler a vaga poderá denunciá-lo. Se o suporte verificar que a
                            denúncia procede, você ficará <b>um mês sem poder postar novas vagas</b> e a vaga que você postou será excluída.
                        </p>
                    </>
                }
            />
        </>
    );
};
