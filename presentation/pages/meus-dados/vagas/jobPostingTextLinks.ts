/**
 * Os contatos do texto de uma vaga da aba "Vagas publicadas" (desde 2026-12-02): o texto vem do backend como foi
 * publicado e, ao chegar, é partido em pedaços; os de contato (endereço da web, e-mail, celular do WhatsApp ou telefone
 * fixo) viram links e o resto fica texto. Os pedaços são desenhados como elementos do React, nunca como HTML, para que
 * um texto de vaga não injete marcação na tela.
 */
export type JobPostingTextPiece =
    | { type: 'text'; text: string }
    | { type: 'url' | 'email' | 'whatsapp' | 'phone'; text: string; href: string };

// endereço da web com protocolo ou começando por www.
const URL_PATTERN = /(?:https?:\/\/|www\.)[^\s<>"']+/i;
const EMAIL_PATTERN = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
// telefone brasileiro com DDD: +55 (11) 98765-4321, 11 98765 4321, 11987654321, (11) 3456-7890
const PHONE_PATTERN = /(?<![\w+])(?:\+?55[\s.-]?)?\(?[1-9]\d\)?[\s.-]?(?:9[\s.]?\d{4}|[2-5]\d{3})[\s.-]?\d{4}(?!\d)/;

const CONTACT_PATTERN = new RegExp(`(${URL_PATTERN.source})|(${EMAIL_PATTERN.source})|(${PHONE_PATTERN.source})`, 'gi');

// pontuação que encerra a frase e não faz parte do endereço
const TRAILING_PUNCTUATION = /[.,;:!?)\]}'"]+$/;

const urlPiece = (matched: string): JobPostingTextPiece => {
    const href = /^https?:\/\//i.test(matched) ? matched : `https://${matched}`;
    return { type: 'url', text: matched, href };
};

const phonePiece = (matched: string): JobPostingTextPiece => {
    const digits = matched.replace(/\D/g, '');
    const nationalNumber = digits.length > 11 ? digits.slice(2) : digits;
    const isCellPhone = nationalNumber.length == 11;
    if (isCellPhone) return { type: 'whatsapp', text: matched, href: `https://wa.me/55${nationalNumber}` };
    return { type: 'phone', text: matched, href: `tel:+55${nationalNumber}` };
};

/** O texto partido em pedaços de texto e de contato, na ordem em que aparecem. */
export const jobPostingTextPieces = (description: string): JobPostingTextPiece[] => {
    const pieces: JobPostingTextPiece[] = [];
    let textStart = 0;
    const pushText = (end: number) => {
        if (end > textStart) pieces.push({ type: 'text', text: description.slice(textStart, end) });
    };
    for (const match of description.matchAll(CONTACT_PATTERN)) {
        const start = match.index ?? 0;
        const [whole, url, email] = match;
        const matched = url ? whole.replace(TRAILING_PUNCTUATION, '') : whole;
        pushText(start);
        textStart = start + matched.length;
        if (url) {
            pieces.push(urlPiece(matched));
            continue;
        }
        if (email) {
            pieces.push({ type: 'email', text: matched, href: `mailto:${matched}` });
            continue;
        }
        pieces.push(phonePiece(matched));
    }
    pushText(description.length);
    return pieces;
};
