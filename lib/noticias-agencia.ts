/**
 * Busca e filtragem de matérias exclusivamente sobre o OCAD publicadas na
 * Agência de Notícias do Acre (agencia.ac.gov.br), com fallback estático
 * cobrindo todo o histórico encontrado (2021–2026).
 */

export interface NoticiaAgencia {
  id: number;
  titulo: string;
  resumo: string;
  url: string;
  publicadoEm: string;
  imagemUrl: string | null;
  imagemAlt: string;
}

interface WpMediaSize {
  source_url?: string;
}

interface WpPost {
  id: number;
  date: string;
  link: string;
  title?: { rendered?: string };
  excerpt?: { rendered?: string };
  _embedded?: {
    "wp:featuredmedia"?: Array<{
      source_url?: string;
      alt_text?: string;
      media_details?: {
        sizes?: Record<string, WpMediaSize | undefined>;
      };
    }>;
  };
}

const API_BASE = "https://agencia.ac.gov.br/wp-json/wp/v2/posts";
const LIMITE_NOTICIAS = 30;

const CONSULTAS_OCAD = [
  '"Orçamento Criança e Adolescente"',
  '"Orçamento da Criança e do Adolescente"',
  '"Orçamento da Criança e Adolescente"',
  '"Comitê de Apuração"',
  '"Comitê do Orçamento"',
  '"Comitê Gestor do Orçamento da Criança"',
] as const;

const REGEX_TEMA_OCAD =
  /(?:orçamento\s+(?:da\s+)?criança\s+e\s+(?:do\s+)?adolescente|comitê\s+(?:de\s+apuração|gestor|estadual)\s+(?:do\s+|da\s+)?(?:orçamento\s+)?(?:da\s+)?criança\s+e\s+(?:do\s+)?adolescente|\bocad\b)/i;

const REGEX_HOMONIMO = /órgão\s+colegiado\s+de\s+acompanhamento/i;

const ENTIDADES_HTML: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&apos;": "'",
  "&#039;": "'",
  "&nbsp;": " ",
  "&hellip;": "…",
  "&ndash;": "–",
  "&mdash;": "—",
  "&lsquo;": "‘",
  "&rsquo;": "’",
  "&ldquo;": "“",
  "&rdquo;": "”",
};

const NOTICIAS_FALLBACK: NoticiaAgencia[] = [
  {
    id: 947362,
    titulo:
      "Estado realiza 2º encontro do comitê do Orçamento da Criança e Adolescente em 2026",
    resumo:
      "O governo do Acre, por meio da Secretaria de Estado de Planejamento (Seplan), realizou, nesta quinta-feira, 21, a segunda reunião do Comitê de Apuração do Orçamento Criança e Adolescente (Ocad) em 2026. O encontro foi realizado na Sala de Governança da Seplan, em Rio Branco, e contou com a presença de representantes dos órgãos envolvidos…",
    url: "https://agencia.ac.gov.br/estado-realiza-2o-encontro-do-comite-do-orcamento-da-crianca-e-adolescente-em-2026/",
    publicadoEm: "2026-05-22T09:08:13",
    imagemUrl:
      "https://agencia.ac.gov.br/wp-content/uploads/2026/05/WhatsApp-Image-2026-05-21-at-14.59.32.jpeg",
    imagemAlt:
      "Reunião do Comitê de Apuração do Orçamento Criança e Adolescente na Seplan",
  },
  {
    id: 930416,
    titulo:
      "Governo do Acre realiza primeiro encontro do comitê do Orçamento da Criança e Adolescente em 2026",
    resumo:
      "O governo do Acre, por meio da Secretaria de Estado de Planejamento (Seplan), realizou, nesta quinta-feira, 26, a primeira reunião do comitê do Orçamento da Criança e do Adolescente (Ocad) em 2026. O encontro foi realizado na sala de Governança da Seplan, em Rio Branco, e contou com a presença de representantes dos órgãos envolvidos…",
    url: "https://agencia.ac.gov.br/governo-do-acre-realiza-primeiro-encontro-do-comite-do-orcamento-da-crianca-e-adolescente-em-2026/",
    publicadoEm: "2026-03-27T08:07:15",
    imagemUrl:
      "https://agencia.ac.gov.br/wp-content/uploads/2026/03/IMG_1270-scaled.jpg",
    imagemAlt:
      "Primeiro encontro de 2026 do comitê do Orçamento da Criança e Adolescente",
  },
  {
    id: 860103,
    titulo:
      "Vice-governadora Mailza avalia resultados da execução orçamentária para crianças e adolescentes do 1º semestre de 2025",
    resumo:
      "Na terceira reunião do Comitê de Apuração do Orçamento da Criança e do Adolescente (OCAD), resultados da execução orçamentária do primeiro semestre foram apresentados na sala de governança da Secretaria de Estado de Planejamento (Seplan). A vice-governadora e secretária de Assistência Social e Direitos Humanos (SEASDH), Mailza Assis, observou os dados apurados e propôs melhorias…",
    url: "https://agencia.ac.gov.br/vice-governadora-mailza-avalia-resultados-da-execucao-orcamentaria-para-criancas-e-adolescentes-do-1o-semestre-de-2025/",
    publicadoEm: "2025-07-30T20:08:28",
    imagemUrl:
      "https://agencia.ac.gov.br/wp-content/uploads/2025/07/WhatsApp-Image-2025-07-30-at-16.45.41.jpeg",
    imagemAlt:
      "Apresentação dos resultados semestrais do OCAD na sala de governança da Seplan",
  },
  {
    id: 838643,
    titulo:
      "Em reunião do Comitê Gestor do Orçamento da Criança e do Adolescente, Instituto Socioeducativo e Educação apresentam avanços nos indicadores",
    resumo:
      "O Comitê Gestor do Orçamento da Criança e do Adolescente do Estado do Acre (Ocad) realizou nesta quinta-feira, 29, sua segunda reunião de 2025, com foco na apresentação dos resultados positivos obtidos pelo Instituto Socioeducativo (ISE) e pela Secretaria de Educação e Cultura (SEE)…",
    url: "https://agencia.ac.gov.br/em-reuniao-do-comite-gestor-do-orcamento-da-crianca-e-do-adolescente-instituto-socioeducativo-e-educacao-apresentam-avancos-nos-indicadores/",
    publicadoEm: "2025-05-30T10:24:10",
    imagemUrl:
      "https://agencia.ac.gov.br/wp-content/uploads/2025/05/WhatsApp-Image-2025-05-29-at-22.40.42-scaled.jpeg",
    imagemAlt:
      "Segunda reunião de 2025 do Comitê Gestor do Orçamento da Criança e do Adolescente",
  },
  {
    id: 818309,
    titulo:
      "Primeira reunião do Comitê Gestor do Orçamento da Criança e do Adolescente 2025 é realizada em Rio Branco",
    resumo:
      "Membros do Comitê de Orçamento da Criança e do Adolescente do Estado do Acre (Ocad) estiveram reunidos nesta quinta-feira, 27, em Rio Branco, para apresentar os resultados de 2024 e alinhar o planejamento de 2025, com ênfase nas metas, orçamento e ajustes necessários, garantindo o bom andamento das ações…",
    url: "https://agencia.ac.gov.br/primeira-reuniao-do-comite-gestor-do-orcamento-da-crianca-e-do-adolescente-2025-e-realizada-em-rio-branco/",
    publicadoEm: "2025-03-28T17:33:57",
    imagemUrl:
      "https://agencia.ac.gov.br/wp-content/uploads/2025/03/a48a660a-e326-41b1-a78f-944b315972b3-scaled.jpeg",
    imagemAlt:
      "Primeira reunião do Comitê Gestor do OCAD 2025 em Rio Branco",
  },
  {
    id: 616658,
    titulo:
      "Vice-governadora Mailza assume presidência do Comitê de Apuração da Criança e do Adolescente",
    resumo:
      "Com o objetivo de reafirmar o compromisso do governo do Acre com a manutenção de políticas públicas que garantam os direitos das crianças e adolescentes, a vice-governadora Mailza esteve reunida nesta terça-feira, 11, com representantes estaduais de diversos poderes, para tratar do Orçamento Criança e Adolescente (Ocad). Na ocasião, Mailza foi aclamada a nova presidente…",
    url: "https://agencia.ac.gov.br/vice-governadora-mailza-assume-presidencia-do-comite-de-apuracao-da-crianca-e-do-adolescente/",
    publicadoEm: "2023-04-12T09:36:57",
    imagemUrl:
      "https://agencia.ac.gov.br/wp-content/uploads/2023/04/EF25BA06-C936-449C-BA58-4C382F97FA27.jpeg",
    imagemAlt:
      "Vice-governadora assume presidência do Comitê de Apuração do OCAD",
  },
  {
    id: 588450,
    titulo:
      "Governo realiza avaliação de desempenho do Orçamento da Criança e do Adolescente de 2022",
    resumo:
      "O governo do Estado do Acre, por meio da Secretaria de Estado de Planejamento e Gestão (Seplag), realizou nesta segunda-feira, 12, a última reunião de avaliação de desempenho do Comitê de Apuração do Orçamento da Criança e do Adolescente (OCAD) em 2022. A reunião ocorreu na sede da Seplag, em Rio Branco…",
    url: "https://agencia.ac.gov.br/governo-realiza-avaliacao-de-desempenho-do-orcamento-da-crianca-e-do-adolescente-de-2022/",
    publicadoEm: "2022-12-13T14:32:33",
    imagemUrl:
      "https://agencia.ac.gov.br/wp-content/uploads/2022/12/WhatsApp-Image-2022-12-13-at-10.51.38.jpeg",
    imagemAlt: "Avaliação de desempenho do OCAD de 2022 na sede da Seplag",
  },
  {
    id: 553335,
    titulo:
      "Comitê do Orçamento Criança e Adolescente se reúne para alinhar metas de 2022",
    resumo:
      "O governo do Acre realizou, na tarde da última terça-feira, 19, a primeira reunião do comitê de apuração do Orçamento Criança e Adolescente (Ocad) em 2022. Coordenada pela Secretaria de Estado de Planejamento e Gestão do Acre (Seplag), a reunião ocorreu na sala de gestão governamental da Seplag…",
    url: "https://agencia.ac.gov.br/comite-do-orcamento-crianca-e-adolescente-se-reune-para-alinhar-metas-de-2022/",
    publicadoEm: "2022-04-20T11:27:08",
    imagemUrl:
      "https://agencia.ac.gov.br/wp-content/uploads/2022/04/WhatsApp-Image-2022-04-20-at-09.23.54.jpeg",
    imagemAlt: "Reunião do Comitê do OCAD para alinhar metas de 2022",
  },
  {
    id: 515751,
    titulo:
      "Comitê Estadual se reúne para discutir ações do Orçamento Criança e Adolescente de 2022",
    resumo:
      "Na última sexta-feira, 17, as entidades que integram o Comitê do Orçamento Criança e Adolescente (Ocad) estiveram reunidas para discutir as metas e os desafios para 2022. Além do governo do Estado, o Ministério Público do Acre (MPE), a Defensoria Pública do Estado (DPE), o Tribunal de Justiça (TJAC) e a sociedade civil fazem parte…",
    url: "https://agencia.ac.gov.br/comite-estadual-se-reune-para-discutir-acoes-do-orcamento-crianca-e-adolescente-de-2022/",
    publicadoEm: "2021-09-20T10:49:56",
    imagemUrl:
      "https://agencia.ac.gov.br/wp-content/uploads/2021/09/35825b7c-abab-4bd7-bc30-76b409ad96fb.jpg",
    imagemAlt: "Reunião do Comitê Estadual do OCAD para ações de 2022",
  },
  {
    id: 502358,
    titulo:
      "Políticas públicas voltadas ao setor marcam o 5º encontro do Comitê Criança e Adolescente",
    resumo:
      "Para que crianças e adolescentes tenham garantidos seus direitos básicos em saúde, alimentação, educação e lazer, o comitê responsável pelo Orçamento Criança e Adolescente (Ocad) realizou sua quinta reunião na tarde desta quarta-feira, 21, em Rio Branco, para finalizar o relatório do orçamento de 2021…",
    url: "https://agencia.ac.gov.br/politicas-publicas-voltadas-ao-setor-marcam-o-5o-encontro-do-comite-crianca-e-adolescente/",
    publicadoEm: "2021-07-22T11:08:44",
    imagemUrl:
      "https://agencia.ac.gov.br/wp-content/uploads/2021/07/WhatsApp-Image-2021-07-21-at-19.25.18.jpeg",
    imagemAlt: "5º encontro do Comitê Criança e Adolescente em Rio Branco",
  },
  {
    id: 501814,
    titulo:
      "Estado compartilha experiência de implantação do Orçamento da Criança e do Adolescente com Prefeitura de Rio Branco",
    resumo:
      "Na tarde desta segunda-feira, 19, a Secretaria de Estado de Planejamento e Gestão do Acre (Seplag) e o Ministério Público do Estado (MPAC) realizaram reunião com a Secretaria de Planejamento da Prefeitura de Rio Branco para orientar a gestão municipal no processo de implantação…",
    url: "https://agencia.ac.gov.br/estado-compartilha-experiencia-de-implantacao-do-orcamento-da-crianca-e-do-adolescente-com-prefeitura-de-rio-branco/",
    publicadoEm: "2021-07-20T11:14:36",
    imagemUrl:
      "https://agencia.ac.gov.br/wp-content/uploads/2021/07/WhatsApp-Image-2021-07-19-at-16.56.29.jpeg",
    imagemAlt:
      "Compartilhamento da experiência do OCAD com a Prefeitura de Rio Branco",
  },
  {
    id: 493302,
    titulo:
      "Governo do Estado apresenta projeto de lei que inclui apuração do Orçamento da Criança e do Adolescente",
    resumo:
      "O governador Gladson Cameli apresentou, nesta sexta-feira, 11, o projeto de lei para incluir a apuração do Orçamento da Criança e do Adolescente (Ocad) ao Orçamento Anual do Estado do Acre. Após a sua divulgação, durante solenidade no Palácio Rio Branco, a proposta segue para votação dos deputados estaduais…",
    url: "https://agencia.ac.gov.br/governo-do-estado-apresenta-projeto-de-lei-que-inclui-apuracao-do-orcamento-da-crianca-e-do-adolescente/",
    publicadoEm: "2021-06-11T19:24:44",
    imagemUrl:
      "https://agencia.ac.gov.br/wp-content/uploads/2021/06/IMG_6763.jpg",
    imagemAlt:
      "Apresentação do projeto de lei do Orçamento da Criança e do Adolescente",
  },
  {
    id: 489864,
    titulo: "Governo discute políticas públicas para crianças e adolescentes",
    resumo:
      "A Secretaria de Estado de Planejamento e Gestão (Seplag) realizou durante duas semanas reuniões de apuração das atividades do Orçamento da Criança e do Adolescente (Ocad). Os encontros de planejamento tiveram início na quarta-feira, 19, e se encerraram nesta quinta-feira, 27…",
    url: "https://agencia.ac.gov.br/governo-discute-politicas-publicas-para-criancas-e-adolescentes/",
    publicadoEm: "2021-05-27T12:51:21",
    imagemUrl:
      "https://agencia.ac.gov.br/wp-content/uploads/2021/05/WhatsApp-Image-2021-05-19-at-15.39.55.jpeg",
    imagemAlt: "Reuniões de apuração das atividades do OCAD na Seplag",
  },
  {
    id: 467117,
    titulo:
      "Governo cria comissão para acompanhar Orçamento Criança e Adolescente no estado",
    resumo:
      "O governo do Acre irá implantar o Orçamento Criança e Adolescente (Ocad) no Estado. Para apresentar a metodologia do programa, a Diretoria de Planejamento e Orçamento Público da Secretaria de Estado de Planejamento e Gestão (Seplag) se reuniu com representantes das secretarias estaduais…",
    url: "https://agencia.ac.gov.br/governo-cria-comissao-para-acompanhar-orcamento-crianca-e-adolescente-no-estado/",
    publicadoEm: "2021-01-15T10:19:39",
    imagemUrl:
      "https://agencia.ac.gov.br/wp-content/uploads/2021/01/MG_8669.jpg",
    imagemAlt:
      "Criação da comissão para acompanhar o Orçamento Criança e Adolescente",
  },
];

function limparTextoHtml(html: string | undefined): string {
  if (!html) return "";
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) =>
      String.fromCodePoint(parseInt(hex, 16)),
    )
    .replace(
      /&(?:amp|lt|gt|quot|apos|#039|nbsp|hellip|ndash|mdash|lsquo|rsquo|ldquo|rdquo);/g,
      (m) => ENTIDADES_HTML[m] ?? m,
    )
    .replace(/\s*\[…\]\s*/g, "…")
    .replace(/\s+/g, " ")
    .trim();
}

function ehNoticiaOcad(titulo: string, resumo: string): boolean {
  const cabecalho = `${titulo} ${resumo}`;
  if (REGEX_HOMONIMO.test(cabecalho)) return false;
  return REGEX_TEMA_OCAD.test(cabecalho);
}

function extrairImagem(post: WpPost): { url: string | null; alt: string } {
  const media = post._embedded?.["wp:featuredmedia"]?.[0];
  if (!media) return { url: null, alt: "" };

  const tamanhos = media.media_details?.sizes;
  const url =
    tamanhos?.large?.source_url ??
    tamanhos?.medium_large?.source_url ??
    media.source_url ??
    null;

  return {
    url,
    alt: limparTextoHtml(media.alt_text),
  };
}

async function consultarWp(termo: string): Promise<WpPost[]> {
  const params = new URLSearchParams({
    search: termo,
    per_page: "50",
    _embed: "1",
  });

  const resp = await fetch(`${API_BASE}?${params.toString()}`, {
    next: { revalidate: 3600 },
    signal: AbortSignal.timeout(5000),
    headers: { Accept: "application/json" },
  });

  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status}`);
  }

  const json = (await resp.json()) as unknown;
  return Array.isArray(json) ? (json as WpPost[]) : [];
}

/**
 * Retorna o histórico de notícias da Agência de Notícias do Acre cujo tema
 * central é o OCAD, ordenadas da mais recente à mais antiga.
 */
export async function buscarNoticiasOcad(): Promise<NoticiaAgencia[]> {
  try {
    const resultados = await Promise.allSettled(
      CONSULTAS_OCAD.map((termo) => consultarWp(termo)),
    );

    const porId = new Map<number, WpPost>();
    for (const r of resultados) {
      if (r.status !== "fulfilled") continue;
      for (const post of r.value) {
        if (post?.id && !porId.has(post.id)) {
          porId.set(post.id, post);
        }
      }
    }

    const noticias: NoticiaAgencia[] = [];
    for (const post of porId.values()) {
      const titulo = limparTextoHtml(post.title?.rendered);
      const resumo = limparTextoHtml(post.excerpt?.rendered);
      if (!titulo || !post.link || !ehNoticiaOcad(titulo, resumo)) continue;

      const { url: imagemUrl, alt: imagemAlt } = extrairImagem(post);
      noticias.push({
        id: post.id,
        titulo,
        resumo,
        url: post.link,
        publicadoEm: post.date,
        imagemUrl,
        imagemAlt: imagemAlt || titulo,
      });
    }

    if (noticias.length === 0) return NOTICIAS_FALLBACK;

    return noticias
      .sort(
        (a, b) =>
          new Date(b.publicadoEm).getTime() - new Date(a.publicadoEm).getTime(),
      )
      .slice(0, LIMITE_NOTICIAS);
  } catch {
    return NOTICIAS_FALLBACK;
  }
}
