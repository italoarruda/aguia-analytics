#!/usr/bin/env python3
"""
Extrai dados estruturados de transcrições usando regex + palavras-chave.
Não requer API key — análise puramente local.
"""

import re
import json
import shutil
from pathlib import Path

TRANSCRICOES_DIR = Path("/Users/italoarruda/Documents/transcricoes")
OUTPUT_FILE = Path(__file__).parent / "output" / "candidates.json"
PUBLIC_FILE = Path(__file__).parent.parent / "public" / "data" / "candidates.json"

# ─── helpers ──────────────────────────────────────────────────────────────────

def norm(text: str) -> str:
    """Lowercase + remove accentuation for matching."""
    import unicodedata
    text = text.lower()
    return unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii")


def find_number_near(text: str, patterns: list[str], window: int = 80) -> float | None:
    """Find the first number within `window` chars of any pattern match."""
    nt = norm(text)
    for pat in patterns:
        for m in re.finditer(pat, nt):
            start = max(0, m.start() - window)
            end = min(len(nt), m.end() + window)
            snippet = nt[start:end]
            nums = re.findall(r'\b(\d+(?:[.,]\d+)?)\b', snippet)
            for n in nums:
                try:
                    val = float(n.replace(",", "."))
                    if val > 0:
                        return val
                except ValueError:
                    pass
    return None


def has_keyword(text: str, keywords: list[str]) -> bool:
    nt = norm(text)
    return any(k in nt for k in keywords)


def count_keyword(text: str, keywords: list[str]) -> int:
    nt = norm(text)
    return sum(nt.count(k) for k in keywords)


# ─── field extractors ─────────────────────────────────────────────────────────

def extract_profissao(text: str) -> str | None:
    nt = norm(text)
    mapping = [
        ("militar",        ["marinha", "exercito", "aeronautica", "forcas armadas", "militar", "oficiais", "colegio naval", "forca aerea"]),
        ("servidor publico estadual", ["servidor estadual", "servidor do estado", "funcao publica estadual"]),
        ("servidor publico federal", ["servidor federal", "funcao publica federal", "servidor da uniao"]),
        ("policia",        ["policia civil", "policia militar", "delegado", "investigador", "escrivao"]),
        ("advogado",       ["advogado", "advocacia", "oab"]),
        ("professor",      ["professor", "lecionar", "ensinar", "escola", "docente"]),
        ("engenheiro",     ["engenheiro", "engenharia"]),
        ("medico",         ["medico", "medicina", "hospital", "clinica"]),
        ("contador",       ["contador", "contabilidade", "contabil"]),
        ("autonomo",       ["autonomo", "freelance", "por conta propria"]),
        ("empresario",     ["empresario", "empresa propria", "dono do negocio", "empreendedor"]),
        ("estudante",      ["so estudava", "apenas estudava", "estudante", "sem trabalhar", "nao trabalhava"]),
        ("desempregado",   ["desempregado", "sem emprego", "estava desempregado"]),
        ("bancario",       ["bancario", "banco", "caixa economica", "bradesco", "itau"]),
        ("analista",       ["analista de sistemas", "analista de ti", "desenvolvedor", "programador", "ti", "tecnologia"]),
    ]
    for label, keys in mapping:
        if any(k in nt for k in keys):
            return label.title()
    return None


def extract_estado_civil(text: str) -> str | None:
    nt = norm(text)
    if re.search(r'\b(sou casad[oa]|era casad[oa]|minha esposa|meu marido|minha mulher|meu esposo)\b', nt):
        return "casado"
    if re.search(r'\b(sou solteiro|era solteiro|solteiro|solteira)\b', nt):
        return "solteiro"
    if re.search(r'\b(divorciado|divorciada|separado|separada)\b', nt):
        return "divorciado"
    # weaker signals
    if has_keyword(text, ["esposa", "marido", "cônjuge", "conjuge", "casamento"]):
        return "casado"
    return None


def extract_filhos(text: str) -> tuple[bool, int | None]:
    nt = norm(text)
    # negative
    if re.search(r'\b(nao tenho filho|sem filhos|nao tinha filho)\b', nt):
        return False, None
    # positive with count
    m = re.search(r'(\b(um|uma|1)\b).{0,20}(filho|filha)\b', nt)
    if m:
        return True, 1
    m = re.search(r'(\b(dois|duas|2)\b).{0,20}(filho|filha)\b', nt)
    if m:
        return True, 2
    m = re.search(r'(\b(tres|3)\b).{0,20}(filho|filha)\b', nt)
    if m:
        return True, 3
    m = re.search(r'(\b(quatro|4)\b).{0,20}(filho|filha)\b', nt)
    if m:
        return True, 4
    m = re.search(r'\b(\d)\s*(filhos?|filhas?)\b', nt)
    if m:
        return True, int(m.group(1))
    if re.search(r'\b(filho|filha|filhos|filhas|crianca|bebe|recém-nascido|recem-nascido)\b', nt):
        return True, None
    return False, None


def extract_inicio_ano(text: str) -> int | None:
    nt = norm(text)
    patterns = [
        r'comece[io]\s*(a estudar|os estudos)?\s*(em|no ano de|em)?\s*(20\d\d)',
        r'(20\d\d)\s*(comece[io]|iniciou|inicio)',
        r'desde\s*(20\d\d)',
        r'estudando\s*desde\s*(20\d\d)',
    ]
    for pat in patterns:
        m = re.search(pat, nt)
        if m:
            for g in m.groups():
                if g and re.match(r'20\d\d', g):
                    yr = int(g)
                    if 2010 <= yr <= 2025:
                        return yr
    # fallback: find year near "comecei"
    for m in re.finditer(r'comec', nt):
        snippet = nt[m.start():m.start()+120]
        years = re.findall(r'20\d\d', snippet)
        for y in years:
            yr = int(y)
            if 2010 <= yr <= 2025:
                return yr
    return None


def extract_tempo_meses(text: str) -> int | None:
    nt = norm(text)
    # "X anos estudando" → X*12
    m = re.search(r'(\d+)\s*anos?\s*(de estudo|estudando|preparando)', nt)
    if m:
        return int(m.group(1)) * 12
    # "X meses"
    m = re.search(r'(\d+)\s*meses?\s*(de estudo|estudando|preparando)', nt)
    if m:
        val = int(m.group(1))
        if 1 <= val <= 120:
            return val
    # "estudei por X anos"
    m = re.search(r'estude[io]\s*por\s*(\d+)\s*anos?', nt)
    if m:
        return int(m.group(1)) * 12
    return None


def extract_tentativas(text: str) -> int | None:
    nt = norm(text)
    # "primeira tentativa" / "aprovado na primeira"
    if re.search(r'(prim[ea]ira tentativa|aprovado na prim[ea]ira|prim[ea]iro concurso que fiz)', nt):
        return 1
    # "X tentativas" / "X concursos"
    m = re.search(r'(\d+)\s*(tentativas?|concursos?\s*(que\s*fiz|anteriores?|antes))', nt)
    if m:
        val = int(m.group(1))
        if 1 <= val <= 30:
            return val
    # ordinal approvals: "segunda", "terceira"...
    ordinals = [("segunda", 2), ("terceira", 3), ("quarta", 4), ("quinta", 5),
                ("sexta", 6), ("setima", 7), ("oitava", 8), ("nona", 9), ("decima", 10)]
    for word, num in ordinals:
        if re.search(rf'{word}\s*(tentativa|vez)', nt):
            return num
    return None


def extract_tentativas_anteriores(text: str) -> list[str]:
    nt = norm(text)
    orgaos = [
        "sefaz_sp", "sefaz_rj", "sefaz_mg", "sefaz_rs", "sefaz_ba", "sefaz_ce",
        "sefaz_go", "sefaz_ms", "sefaz_mt", "sefaz_es", "sefaz_sc", "sefaz_pe",
        "sefa_pa", "sefa_rr", "tce_sp", "tce_rj", "tce_mg", "tcu", "cgu",
        "iss_sp", "iss_rj", "iss_campinas", "pf", "prf", "mte", "afrfb",
        "cvm", "stn", "pgfn", "agu", "trf", "tre",
    ]
    # also look for mentions like "fiz SEFAZ SP", "tentei SEFAZ", "fiz o concurso da Receita Federal"
    extra_patterns = [
        (r'receita federal', "AFRFB"),
        (r'policia federal', "PF"),
        (r'policia rodoviaria', "PRF"),
        (r'auditoria\s*do\s*trabalho', "MTE"),
        (r'cvm', "CVM"),
        (r'tesouro nacional', "STN"),
    ]
    found = set()
    for orgao in orgaos:
        if orgao.replace("_", " ") in nt or orgao in nt:
            found.add(orgao.upper())
    for pat, label in extra_patterns:
        if re.search(pat, nt):
            found.add(label)
    return list(found)


def extract_metodo_questoes(text: str) -> str | None:
    nt = norm(text)
    has_qaq = has_keyword(text, ["questão por questão", "questao por questao", "uma por uma", "questao a questao", "questão a questão"])
    has_sim = has_keyword(text, ["simulado", "provas completas", "prova completa"])
    if has_qaq and has_sim:
        return "ambos"
    if has_qaq:
        return "questao_a_questao"
    if has_sim:
        return "simulado"
    return None


def extract_periodo(text: str) -> str | None:
    nt = norm(text)
    scores = {
        "manha":    count_keyword(text, ["manha", "manhã", "de manha", "pela manha", "cedo"]),
        "tarde":    count_keyword(text, ["tarde", "a tarde", "pela tarde"]),
        "noite":    count_keyword(text, ["noite", "a noite", "pela noite", "estudava a noite"]),
        "madrugada":count_keyword(text, ["madrugada", "de madrugada", "na madrugada"]),
    }
    if max(scores.values()) == 0:
        return None
    best = max(scores, key=lambda k: scores[k])
    # check if multiple periods mentioned equally → variado
    top = sorted(scores.values(), reverse=True)
    if len(top) >= 2 and top[0] > 0 and top[1] > 0 and top[0] <= top[1] * 1.5:
        return "variado"
    return best


def extract_horas_dia(text: str) -> float | None:
    nt = norm(text)
    patterns = [
        r'(\d+(?:[.,]\d+)?)\s*horas?\s*(por dia|diarias?|ao dia)',
        r'(\d+(?:[.,]\d+)?)\s*h\s*(por dia|/dia)',
        r'estudava\s*(\d+(?:[.,]\d+)?)\s*horas?',
        r'(\d+(?:[.,]\d+)?)\s*horas?\s*de estudo',
    ]
    for pat in patterns:
        m = re.search(pat, nt)
        if m:
            try:
                val = float(m.group(1).replace(",", "."))
                if 1 <= val <= 20:
                    return val
            except ValueError:
                pass
    return None


def extract_horas_semana(text: str) -> float | None:
    nt = norm(text)
    patterns = [
        r'(\d+(?:[.,]\d+)?)\s*horas?\s*(por semana|semanais?|na semana)',
        r'(\d+(?:[.,]\d+)?)\s*h\s*(por semana|/semana)',
    ]
    for pat in patterns:
        m = re.search(pat, nt)
        if m:
            try:
                val = float(m.group(1).replace(",", "."))
                if 5 <= val <= 120:
                    return val
            except ValueError:
                pass
    return None


def extract_plataformas_curso(text: str) -> list[str]:
    nt = norm(text)
    found = []
    # Exact multi-word phrases — unambiguous
    exact = [
        ("Estratégia",    ["estrategia concursos"]),
        ("Direção",       ["direcao concursos"]),
        ("CERS",          ["cers concursos", "plataforma cers"]),
        ("Aprovados",     ["aprovados.com", "aprovados concursos"]),
        ("Alfacon",       ["alfacon"]),
        ("JusPodivm",     ["juspodivm"]),
        ("Damásio",       ["damasio concursos"]),
        ("CEJUR",         ["cejur"]),
        ("Torne-se",      ["torne-se", "tornese"]),
        ("Verbojurídico", ["verbojuridico"]),
    ]
    for label, keys in exact:
        if any(k in nt for k in keys):
            found.append(label)
    # Word-boundary patterns for short ambiguous terms
    if re.search(r'\bgran\b', nt):
        found.append("Gran")
    return found


def extract_plataformas_questoes(text: str) -> list[str]:
    nt = norm(text)
    plats = {
        "TecConcursos":          ["tecconcursos", "tec concursos"],
        "QConcursos":            ["qconcursos", "q concursos"],
        "PConcursos":            ["pconcursos"],
        "Questões de Concursos": ["questoes de concursos", "qdc"],
        "ProvaFácil":            ["provafacil"],
        "Estratégia Questões":   ["estrategia questoes"],
    }
    found = []
    for label, keys in plats.items():
        if any(k in nt for k in keys):
            found.append(label)
    return found


def extract_features_plataforma(text: str) -> list[str]:
    nt = norm(text)
    feats = {
        "planejamento": ["planejamento", "cronograma", "plano de estudo"],
        "camicaz":      ["camicaz", "kamicase", "kamikaze"],
        "sos":          ["sos", "s.o.s"],
        "olho_na_vaga": ["olho na vaga", "olho-na-vaga"],
        "consultor":    ["consultor", "consultoria", "orientador"],
        "bizus":        ["bizus", "bizu", "dicas do professor"],
        "tarefas":      ["tarefas", "lista de tarefas"],
        "comparativo":  ["comparativo", "comparacao de desempenho", "comparar desempenho"],
    }
    found = []
    for key, keywords in feats.items():
        if any(k in nt for k in keywords):
            found.append(key)
    return found


def extract_disciplinas(text: str) -> tuple[list[str], list[str]]:
    """Returns (fortes, fracas)."""
    nt = norm(text)
    disciplinas = [
        ("Português",         ["portugues", "lingua portuguesa", "redacao"]),
        ("Matemática",        ["matematica", "raciocinio logico", "logica matematica"]),
        ("Raciocínio Lógico", ["raciocinio logico", "logica"]),
        ("Direito Tributário",["direito tributario", "tributario"]),
        ("Direito Constitucional", ["direito constitucional", "constitucional"]),
        ("Direito Administrativo", ["direito administrativo", "administrativo"]),
        ("Direito Penal",     ["direito penal", "penal"]),
        ("Direito Civil",     ["direito civil", "civil"]),
        ("Contabilidade",     ["contabilidade", "contabil"]),
        ("Auditoria",         ["auditoria"]),
        ("Legislação Tributária", ["legislacao tributaria", "legislacao fiscal"]),
        ("AFO",               [" afo ", "administracao financeira", "orcamentaria"]),
        ("Informática",       ["informatica", "ti", "tecnologia da informacao"]),
        ("Inglês",            ["ingles", "lingua inglesa"]),
        ("Atualidades",       ["atualidades"]),
        ("Economia",          ["economia", "macroeconomia", "microeconomia"]),
    ]
    pos_context = ["facil", "gosto", "boa", "bom", "forte", "tranquilo", "dominio", "prefiro", "melhor", "afinidade"]
    neg_context = ["dificil", "fraco", "fraca", "problema", "dificuldade", "odiava", "odiei", "sofri", "sofria", "pior", "nao gostava", "nao gosto", "nao tinha afinidade"]

    fortes, fracas = [], []
    for label, keys in disciplinas:
        for key in keys:
            positions = [m.start() for m in re.finditer(re.escape(key), nt)]
            for pos in positions:
                snippet = nt[max(0, pos-100):pos+100]
                is_pos = any(p in snippet for p in pos_context)
                is_neg = any(n in snippet for n in neg_context)
                if is_pos and not is_neg and label not in fortes:
                    fortes.append(label)
                if is_neg and not is_pos and label not in fracas:
                    fracas.append(label)
    return fortes[:8], fracas[:8]


def extract_desafios(text: str) -> list[str]:
    nt = norm(text)
    desafios_map = {
        "filhos":          ["filho", "filha", "crianca", "bebe", "cuidar dos filhos", "criancas"],
        "trabalho":        ["trabalho", "trabalhava", "conciliar trabalho", "emprego"],
        "mudanca_cidade":  ["mudanca de cidade", "mudar de cidade", "mudei de cidade", "mudanca de estado", "mudar de estado"],
        "saude_mental":    ["ansiedade", "depressao", "saude mental", "psicologico", "burnout", "saude psicologica", "crise"],
        "financeiro":      ["financeiro", "financeira", "dinheiro", "grana", "custo", "financiamento", "pagar curso"],
        "rotina_militar":  ["rotina militar", "marinha", "exercito", "aeronautica", "forcas armadas", "militar", "quartel"],
        "gestacao":        ["gravidez", "gravida", "gestacao", "gestante", "bebe nasceu", "recem-nascido", "recem nascido"],
        "falta_tempo":     ["falta de tempo", "pouco tempo", "nao tinha tempo", "tempo escasso"],
    }
    found = []
    for key, keywords in desafios_map.items():
        if any(k in nt for k in keywords):
            found.append(key)
    return found


def extract_sentimento(text: str) -> str:
    nt = norm(text)
    positivos = ["feliz", "gratidao", "muito bom", "excelente", "otimo", "maravilhoso",
                 "incrivel", "recomendo", "valeu a pena", "realizacao", "sonho realizado",
                 "satisfeito", "alegria", "orgulho"]
    negativos = ["dificil", "sofrimento", "sofri", "choro", "chorei", "desistir",
                 "desanimo", "frustracao", "frustrado", "pesado", "custou muito"]
    pos = sum(nt.count(p) for p in positivos)
    neg = sum(nt.count(n) for n in negativos)
    if pos > 0 and neg == 0:
        return "positivo"
    if pos > neg * 2:
        return "positivo"
    if neg > 0 and pos == 0:
        return "neutro"
    return "misto"


# ─── filename parser (same as before) ────────────────────────────────────────

def parse_filename(filename: str) -> dict:
    stem = Path(filename).stem
    sexo = "F" if "Aprovada" in stem else "M"
    nome_match = re.search(r"- ([^-]+?) -\s*\d", stem)
    if not nome_match:
        nome_match = re.search(r"Aprovad[oa] - (.+?) -", stem, re.IGNORECASE)
    nome = nome_match.group(1).strip() if nome_match else stem
    col_match = re.search(r"(\d+)[°º]", stem)
    colocacao = int(col_match.group(1)) if col_match else None
    modalidade = "ampla"
    stem_lower = stem.lower()
    if "cotas" in stem_lower or "(ppi)" in stem_lower:
        modalidade = "cotas"
    elif "negro" in stem_lower or "(negro)" in stem_lower:
        modalidade = "negro"
    elif "pcd" in stem_lower or "(pcd)" in stem_lower:
        modalidade = "pcd"
    orgao_match = re.search(
        r"\b(SEFAZ?_[A-Z]{2}|SEFA_[A-Z]{2}|TCE_[A-Z]{2}|TCU|CGE_[A-Z]{2}|CGM_[A-Z]{2}|ISS_[A-Z\w]+|PC_[A-Z]{2}|PM_[A-Z]{2}|PF|MTE|AFRFB|CVM|STN|TRE_[A-Z]{2}|TCDF|CGDF)\b",
        stem, re.IGNORECASE,
    )
    orgao = orgao_match.group(1).upper() if orgao_match else "OUTRO"
    estado_match = re.search(r"_([A-Z]{2})\b", orgao)
    estado = estado_match.group(1) if estado_match else "BR"
    cargo = "Outro"
    cargo_patterns = [
        ("Auditor-Fiscal",             r"Auditor-?Fiscal"),
        ("Auditor Fiscal",             r"Auditor Fiscal"),
        ("Fiscal de Receitas",         r"Fiscal de Receitas"),
        ("Auditor de Controle Externo",r"Auditor de Controle Externo"),
        ("Auditor de Controle Interno",r"Auditor de Controle Interno"),
        ("Agente de Polícia Federal",  r"Agente de Pol[ií]cia Federal"),
        ("Escrivão PF",                r"Escrivão de Pol[ií]cia Federal"),
        ("Delegado PF",                r"Delegado"),
        ("Auditor-Fiscal do Trabalho", r"Auditor-?Fiscal do Trabalho"),
        ("Analista Judiciário",        r"Analista Judici[aá]rio"),
        ("Analista Fazendário",        r"Analista (?:do )?(?:Tesouro|Finanças|Fazend)"),
        ("Oficial PM",                 r"Oficial PM"),
        ("Oficial Investigador",       r"Oficial Investigador"),
        ("Investigador PC",            r"Investigador de Pol[ií]cia"),
        ("Escrivão PC",                r"Escrivão(?: de Polícia)?(?! Federal)"),
        ("Agente de Tributos",         r"Agente de Tributos"),
        ("Inspetor CVM",               r"Inspetor"),
        ("ISS Auditor",                r"\bISS\b"),
    ]
    for label, pattern in cargo_patterns:
        if re.search(pattern, stem, re.IGNORECASE):
            cargo = label
            break
    return {"nome": nome, "sexo": sexo, "colocacao": colocacao, "cargo": cargo,
            "orgao": orgao, "estado": estado, "modalidade": modalidade, "arquivo": filename}


# ─── main ────────────────────────────────────────────────────────────────────

def extract_from_text(text: str) -> dict:
    tem_filhos, num_filhos = extract_filhos(text)
    fortes, fracas = extract_disciplinas(text)
    return {
        "profissao_anterior":   extract_profissao(text),
        "estado_civil":         extract_estado_civil(text),
        "tem_filhos":           tem_filhos,
        "num_filhos":           num_filhos,
        "inicio_estudos_ano":   extract_inicio_ano(text),
        "tempo_estudo_meses":   extract_tempo_meses(text),
        "num_tentativas":       extract_tentativas(text),
        "tentativas_anteriores":extract_tentativas_anteriores(text),
        "metodo_questoes":      extract_metodo_questoes(text),
        "usa_anki":             has_keyword(text, ["anki"]),
        "usa_chatgpt":          has_keyword(text, ["chatgpt", "chat gpt", "chat-gpt", "gpt-4", "gpt4", "ia generativa"]),
        "usa_resumo_proprio":   has_keyword(text, ["resumo proprio", "resumo manuscrito", "fichamento", "caderno", "caderninho", "escrevi resumos", "fiz resumos", "resumia"]),
        "deletou_redes_sociais":has_keyword(text, ["deletei", "apaguei", "excluí", "excluiu", "desinstale", "desinstalei"]) and
                                has_keyword(text, ["instagram", "tiktok", "twitter", "redes sociais", "facebook", "whatsapp"]),
        "periodo_estudo":       extract_periodo(text),
        "horas_dia":            extract_horas_dia(text),
        "horas_semana":         extract_horas_semana(text),
        "plataformas_curso":    extract_plataformas_curso(text),
        "plataformas_questoes": extract_plataformas_questoes(text),
        "features_plataforma":  extract_features_plataforma(text),
        "usa_camicaz":          has_keyword(text, ["camicaz", "kamicase", "kamikaze"]),
        "disciplinas_fortes":   fortes,
        "disciplinas_fracas":   fracas,
        "desafios":             extract_desafios(text),
        "mencionou_desistencia":has_keyword(text, ["desistir", "desisti", "pensei em desistir", "quis desistir", "ia desistir", "desanimo", "queria desistir"]),
        "recomendou_plataforma":has_keyword(text, ["recomendo", "indico", "indique", "vale a pena assinar", "plataforma incrivel", "melhor plataforma"]),
        "sentimento_geral":     extract_sentimento(text),
    }


def load_existing() -> dict:
    if OUTPUT_FILE.exists():
        with open(OUTPUT_FILE, encoding="utf-8") as f:
            data = json.load(f)
        return {c["arquivo"]: c for c in data}
    return {}


def save(candidates: list[dict]) -> None:
    OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(candidates, f, ensure_ascii=False, indent=2)
    PUBLIC_FILE.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy(OUTPUT_FILE, PUBLIC_FILE)


def main() -> None:
    txt_files = sorted(TRANSCRICOES_DIR.glob("*.txt"))
    valid_files = [
        f for f in txt_files
        if "Transcrição não disponível" not in f.read_text(encoding="utf-8", errors="replace")[:200]
    ]
    total = len(valid_files)
    print(f"{total} transcrições válidas encontradas.\n")

    existing = load_existing()
    # re-process if LLM data missing (only filename fields present)
    to_process = [f for f in valid_files if f.name not in existing or "profissao_anterior" not in existing[f.name]]
    candidates = [existing[f.name] for f in valid_files if f.name in existing and "profissao_anterior" in existing[f.name]]
    already = total - len(to_process)
    print(f"{already} já processados, {len(to_process)} restantes.\n")

    for i, path in enumerate(to_process, start=already + 1):
        filename = path.name
        print(f"[{i}/{total}] {filename[:72]}", end=" ", flush=True)
        base = parse_filename(filename)
        try:
            text = path.read_text(encoding="utf-8", errors="replace")
            llm_data = extract_from_text(text)
            candidate = {**base, **llm_data}
        except Exception as e:
            print(f"ERRO: {e}")
            candidate = {**base}
            candidates.append(candidate)
            existing[filename] = candidate
            save(candidates)
            continue

        candidates.append(candidate)
        existing[filename] = candidate
        if i % 10 == 0 or i == total:
            save(candidates)
        print("✓")

    save(candidates)
    print(f"\nConcluído. {len(candidates)} candidatos em {OUTPUT_FILE}")


if __name__ == "__main__":
    main()
