'use client';
import React, { useState } from 'react';
import Link from 'next/link';
import { Modal } from '@/presentation/components/source/Modal';

/**
 * A faixa de "Vagas compatíveis" quando nenhuma vaga combina com o currículo (desde 2026-12-01), com o link "Porque?":
 * o modal explica por que há vagas no sistema que não aparecem ao candidato. As regras são as do backend
 * (VisBusinessPositionsOpenToTheResume, VisBusinessResumeMatchesTheFilters e VisResumeRecruiterRule): quem recebe os
 * currículos, validade, filtros da vaga e a compatibilidade entre recrutador e currículo.
 */
export const NoPositionsMessage = () => {
    const [explaining, setExplaining] = useState(false);

    return (
        <div className="panel mt-6">
            Nenhuma vaga aberta aos candidatos combina com o seu currículo agora. Volte em outro momento.{' '}
            <button type="button" className="font-semibold text-primary underline hover:no-underline" onClick={() => setExplaining(true)}>
                Porque?
            </button>
            <Modal visible={explaining} setVisible={setExplaining} title="Por que não aparecem vagas para mim?" size="xl">
                <div className="space-y-4 text-sm leading-relaxed">
                    <p>
                        Pode haver vagas cadastradas no sistema e, mesmo assim, nenhuma aparecer aqui. Esta aba mostra somente as vagas em que o seu currículo
                        realmente tem chance: não é uma lista de todas as vagas, e sim das vagas que combinam com você e que estão abertas para você se
                        candidatar.
                    </p>

                    <div>
                        <h6 className="mb-1 font-semibold">1. Nem toda vaga recebe currículos direto dos candidatos</h6>
                        <p>
                            Ao cadastrar uma vaga, o recrutador escolhe como quer receber os currículos. Muitos preferem recebê-los automaticamente, por e-mail, de
                            hora em hora, por dia ou por semana, sem que o candidato precise se candidatar. Essas vagas não aparecem aqui, mas o seu currículo
                            continua sendo enviado a elas quando combina com os filtros.
                        </p>
                    </div>

                    <div>
                        <h6 className="mb-1 font-semibold">2. A vaga pode ter vencido ou sido encerrada</h6>
                        <p>Vagas fora do prazo de validade, desativadas ou apagadas pelo recrutador saem da lista.</p>
                    </div>

                    <div>
                        <h6 className="mb-1 font-semibold">3. O seu currículo precisa atender a todos os filtros da vaga</h6>
                        <p className="mb-1">Basta um item fora para a vaga não aparecer:</p>
                        <ul className="list-disc space-y-1 pl-6">
                            <li>a área do currículo (por exemplo, tecnologia);</li>
                            <li>as regiões (DDDs) da vaga, quando ela não aceita o Brasil todo;</li>
                            <li>todas as habilidades exigidas, ou uma mais específica dentro delas (quem sabe Spring atende a uma vaga que pede Java);</li>
                            <li>a senioridade, pelos anos de experiência informados;</li>
                            <li>os idiomas exigidos;</li>
                            <li>a pretensão salarial (CLT ou PJ) dentro do orçamento da vaga, ou a pretensão marcada como negociável quando a vaga pede;</li>
                            <li>a disponibilidade para começar dentro do prazo da vaga;</li>
                            <li>para vagas temporárias, o tempo de contrato aceito;</li>
                            <li>quando a vaga pede, disponibilidade para viajar ou ser pessoa com deficiência (PcD).</li>
                        </ul>
                    </div>

                    <div>
                        <h6 className="mb-1 font-semibold">4. Escolhas suas e do recrutador</h6>
                        <ul className="list-disc space-y-1 pl-6">
                            <li>vagas de empresas que você marcou como proibidas no seu currículo não aparecem para você;</li>
                            <li>se o recrutador já viu o seu currículo e o marcou como indesejado, as vagas dele não aparecem mais;</li>
                            <li>recrutadores que pediram para não receber currículos também ficam de fora.</li>
                        </ul>
                    </div>

                    <div>
                        <h6 className="mb-1 font-semibold">O que você pode fazer</h6>
                        <p>
                            Mantenha o seu currículo completo e atualizado: habilidades, regiões, pretensões, idiomas e disponibilidade. Quanto mais fiel ele
                            estiver, mais vagas vão combinar com você.{' '}
                            <Link href="/meus-dados/sobre-mim" className="text-primary underline">
                                Revisar o meu currículo
                            </Link>
                            . Veja também a aba{' '}
                            <Link href="/meus-dados/vagas?tab=posts" className="text-primary underline" onClick={() => setExplaining(false)}>
                                Posts do linkedin
                            </Link>
                            , com as vagas publicadas nesta semana que encontraram o seu currículo.
                        </p>
                    </div>
                </div>
            </Modal>
        </div>
    );
};
