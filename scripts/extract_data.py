#!/usr/bin/env python3
"""
Extrai dados estruturados de transcrições de entrevistas "Live com Aprovado"
usando a API do Claude (claude-haiku-4-5) e salva em JSON incremental.
"""

import os
import re
import json
import shutil
from pathlib import Path
from dotenv import load_dotenv

# load .env from project root (two levels up from scripts/)
load_dotenv(Path(__file__).parent.parent / ".env")

import anthropic

TRANSCRICOES_DIR = Path("/Users/italoarruda/Documents/transcricoes")
OUTPUT_FILE = Path(__file__).parent / "output" / "candidates.json"
PUBLIC_FILE = Path(__file__).parent.parent / "public" / "data" / "candidates.json"

client = anthropic.Anthropic()

EXTRACT_PROMPT = """Analise a transcrição abaixo de uma entrevista com um candidato aprovado em concurso público brasileiro. Extraia as seguintes informações e retorne SOMENTE um objeto JSON válido, sem texto adicional.

Se uma informação não for mencionada, use null para strings/numbers ou false para booleans.

Campos a extrair:
- profissao_anterior: string — profissão antes do concurso (ex: "Militar", "Servidor público estadual", "Empregado CLT", "Autônomo", "Estudante", "Desempregado")
- estado_civil: string — "solteiro", "casado", "divorciado" ou null
- tem_filhos: boolean
- num_filhos: number ou null
- inicio_estudos_ano: number — ano em que começou a estudar para concursos (ex: 2021)
- tempo_estudo_meses: number — estimativa de meses estudando antes de ser aprovado
- num_tentativas: number — quantos concursos tentou antes de ser aprovado (incluindo o que foi aprovado)
- tentativas_anteriores: array de strings — nomes dos concursos tentados antes (ex: ["SEFAZ_SP", "ISS_RJ"])
- metodo_questoes: string — "questao_a_questao", "simulado" ou "ambos"
- usa_anki: boolean
- usa_chatgpt: boolean
- usa_resumo_proprio: boolean — fez resumos próprios (manuscritos ou digitados)
- deletou_redes_sociais: boolean
- periodo_estudo: string — "manha", "tarde", "noite", "madrugada" ou "variado"
- horas_dia: number ou null — horas de estudo por dia (média estimada)
- horas_semana: number ou null — horas de estudo por semana
- plataformas_curso: array de strings — plataformas de videoaulas usadas (ex: ["Estratégia", "Direção", "Gran"])
- plataformas_questoes: array de strings — plataformas de questões usadas (ex: ["TecConcursos", "QConcursos", "CEBRASPE"])
- features_plataforma: array de strings — features da plataforma mencionadas como importantes. Use apenas: "planejamento", "camicaz", "sos", "olho_na_vaga", "consultor", "bizus", "tarefas", "comparativo"
- usa_camicaz: boolean — mencionou usar o "Camicaz" ou "Kamicase"
- disciplinas_fortes: array de strings — disciplinas que se saiu bem
- disciplinas_fracas: array de strings — disciplinas que teve dificuldade
- desafios: array de strings — principais obstáculos. Use apenas: "filhos", "trabalho", "mudanca_cidade", "saude_mental", "financeiro", "rotina_militar", "gestacao", "falta_tempo", "outros"
- mencionou_desistencia: boolean — mencionou querer desistir
- recomendou_plataforma: boolean
- sentimento_geral: string — "positivo", "neutro" ou "misto"

Transcrição:
"""


def parse_filename(filename: str) -> dict:
    """Extrai campos estruturados do nome do arquivo."""
    stem = Path(filename).stem

    # sexo: "Aprovada" → F, "Aprovado" → M
    sexo = "F" if "Aprovada" in stem else "M"

    # nome: após "Live com Aprovado/a - " ou "Live com aprovado/a - "
    nome_match = re.search(r"- ([^-]+?) -\s*\d", stem)
    if not nome_match:
        nome_match = re.search(r"Aprovad[oa] - (.+?) -", stem, re.IGNORECASE)
    nome = nome_match.group(1).strip() if nome_match else stem

    # colocação
    col_match = re.search(r"(\d+)[°º]", stem)
    colocacao = int(col_match.group(1)) if col_match else None

    # modalidade
    modalidade = "ampla"
    stem_lower = stem.lower()
    if "cotas" in stem_lower or "(ppi)" in stem_lower:
        modalidade = "cotas"
    elif "negro" in stem_lower or "(negro)" in stem_lower:
        modalidade = "negro"
    elif "pcd" in stem_lower or "(pcd)" in stem_lower or "pcD" in stem:
        modalidade = "pcd"

    # órgão e estado — pega a última parte do nome (ex: SEFAZ_SP, SEFA_PA, PF, MTE)
    orgao_match = re.search(
        r"\b(SEFAZ?_[A-Z]{2}|SEFA_[A-Z]{2}|TCE_[A-Z]{2}|TCU|CGE_[A-Z]{2}|CGM_[A-Z]{2}|ISS_[A-Z\w]+|PC_[A-Z]{2}|PM_[A-Z]{2}|PF|MTE|AFRFB|CVM|STN|TRE_[A-Z]{2}|TCDF|CGDF)\b",
        stem,
        re.IGNORECASE,
    )
    orgao = orgao_match.group(1).upper() if orgao_match else "OUTRO"

    # estado: pega o sufixo depois de _
    estado_match = re.search(r"_([A-Z]{2})\b", orgao)
    estado = estado_match.group(1) if estado_match else "BR"

    # cargo: busca entre colocação e órgão
    cargo = "Outro"
    cargo_patterns = [
        ("Auditor-Fiscal", r"Auditor-?Fiscal"),
        ("Auditor Fiscal", r"Auditor Fiscal"),
        ("Fiscal de Receitas", r"Fiscal de Receitas"),
        ("Auditor de Controle Externo", r"Auditor de Controle Externo"),
        ("Auditor de Controle Interno", r"Auditor de Controle Interno"),
        ("Agente de Polícia Federal", r"Agente de Pol[ií]cia Federal"),
        ("Escrivão PF", r"Escrivão de Pol[ií]cia Federal"),
        ("Delegado PF", r"Delegado"),
        ("Auditor-Fiscal do Trabalho", r"Auditor-?Fiscal do Trabalho"),
        ("Analista Judiciário", r"Analista Judici[aá]rio"),
        ("Analista Fazendário", r"Analista (?:do )?(?:Tesouro|Finanças|Fazend)"),
        ("Oficial PM", r"Oficial PM"),
        ("Oficial Investigador", r"Oficial Investigador"),
        ("Investigador PC", r"Investigador de Pol[ií]cia"),
        ("Escrivão PC", r"Escrivão(?: de Polícia)?(?! Federal)"),
        ("Agente de Tributos", r"Agente de Tributos"),
        ("Inspetor CVM", r"Inspetor"),
        ("ISS Auditor", r"\bISS\b"),
    ]
    for label, pattern in cargo_patterns:
        if re.search(pattern, stem, re.IGNORECASE):
            cargo = label
            break

    return {
        "nome": nome,
        "sexo": sexo,
        "colocacao": colocacao,
        "cargo": cargo,
        "orgao": orgao,
        "estado": estado,
        "modalidade": modalidade,
        "arquivo": filename,
    }


def extract_with_llm(text: str) -> dict:
    # limit text to ~4000 chars to keep costs low (haiku is fast + cheap)
    truncated = text[:8000]
    message = client.messages.create(
        model="claude-haiku-4-5-20251001",
        max_tokens=1024,
        messages=[{"role": "user", "content": EXTRACT_PROMPT + truncated}],
    )
    raw = message.content[0].text.strip()
    # strip markdown code fences if present
    raw = re.sub(r"^```(?:json)?\s*", "", raw)
    raw = re.sub(r"\s*```$", "", raw)
    return json.loads(raw)


def load_existing() -> dict:
    """Retorna dict {arquivo: dados} dos candidatos já processados."""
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
    candidates = list(existing.values())
    already = len(existing)
    print(f"{already} já processados, {total - already} restantes.\n")

    for i, path in enumerate(valid_files, start=1):
        filename = path.name
        if filename in existing:
            print(f"[{i}/{total}] Pulando (já processado): {filename[:60]}")
            continue

        print(f"[{i}/{total}] Extraindo: {filename[:72]}")
        base = parse_filename(filename)
        try:
            text = path.read_text(encoding="utf-8", errors="replace")
            llm_data = extract_with_llm(text)
            candidate = {**base, **llm_data}
        except Exception as e:
            print(f"        ERRO: {e}")
            candidate = {**base}

        candidates.append(candidate)
        existing[filename] = candidate
        save(candidates)
        print(f"        OK")

    print(f"\nConcluído. {len(candidates)} candidatos em {OUTPUT_FILE}")


if __name__ == "__main__":
    main()
