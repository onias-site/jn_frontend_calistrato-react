/**
 * A aba "Vagas publicadas" de "Meus dados → Minhas vagas" (desde 2026-12-01): as vagas que o suporte publicou nesta
 * semana (comando /salvarVaga do bot) e cuja busca achou o currículo do candidato logado, como
 * GET /resume/{email}/job-postings as devolve.
 */
export type JobPostingOfTheResume = {
    // o texto da vaga, como foi publicado
    description: string;
    // o momento da publicação, em milissegundos
    timestamp: number;
    id: string;
    // desde 2026-12-10: o postId da vaga, que a denúncia envia, e o link do contato, vazio quando o contato não é um link
    postId?: string;
    contactLink?: string;
};

/** As abas da tela, pelo parâmetro "tab" do endereço: sem ele (ou com outro valor), as vagas compatíveis. */
export type MyPositionsTab = 'positions' | 'posts';

export const tabOf = (parameter: string | null | undefined): MyPositionsTab => (parameter == 'posts' ? 'posts' : 'positions');

const pad = (value: number) => String(value).padStart(2, '0');

const dayLabel = (date: Date) => `${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;

/** As publicadas por último primeiro. */
export const newestPostsFirst = (jobPostings: JobPostingOfTheResume[]) => [...jobPostings].sort((first, second) => Number(second.timestamp) - Number(first.timestamp));

/** O momento da publicação como o candidato lê: "01/12/2026 às 14:05". */
export const publishedAtLabel = (timestamp: number) => {
    const date = new Date(Number(timestamp));
    return `${dayLabel(date)}/${date.getFullYear()} às ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

/** A semana de uma data, de domingo a sábado (a mesma regra da API): "29/11 a 05/12". */
export const weekLabel = (today: Date) => {
    const sunday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay());
    const saturday = new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + 6);
    return `${dayLabel(sunday)} a ${dayLabel(saturday)}`;
};
