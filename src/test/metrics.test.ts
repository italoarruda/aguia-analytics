import { describe, it, expect } from "vitest";

// ─── Candidate metrics types (subset of lib/types.ts Candidate) ───────────────

interface MetricRecord {
  nome?: unknown;
  cargo?: unknown;
  orgao?: unknown;
  colocacao?: unknown;
  horas_dia?: unknown;
  horas_semana?: unknown;
  inicio_estudos_ano?: unknown;
  tempo_estudo_meses?: unknown;
  num_tentativas?: unknown;
}

// ─── Validation helpers ───────────────────────────────────────────────────────

function validateRequiredFields(record: MetricRecord): { valid: boolean; missing: string[] } {
  const required: (keyof MetricRecord)[] = ["nome", "cargo", "orgao"];
  const missing = required.filter(
    (f) => record[f] === undefined || record[f] === null || String(record[f]).trim() === ""
  );
  return { valid: missing.length === 0, missing };
}

function isPositiveNumberOrNull(value: unknown): boolean {
  if (value === null || value === undefined) return true; // optional fields are ok when absent
  const n = Number(value);
  return !isNaN(n) && n > 0;
}

function validateNumericMetrics(record: MetricRecord): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const numericFields: (keyof MetricRecord)[] = [
    "horas_dia",
    "horas_semana",
    "tempo_estudo_meses",
    "num_tentativas",
  ];

  for (const field of numericFields) {
    if (record[field] !== undefined && record[field] !== null) {
      const n = Number(record[field]);
      if (isNaN(n) || n <= 0) {
        errors.push(`${field} must be a positive number`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

function validateColocacao(colocacao: unknown): boolean {
  if (colocacao === null || colocacao === undefined) return true; // optional
  const n = Number(colocacao);
  return !isNaN(n) && Number.isInteger(n) && n >= 1;
}

function validateInicioEstudosAno(ano: unknown): boolean {
  if (ano === null || ano === undefined) return true;
  const n = Number(ano);
  const currentYear = new Date().getFullYear();
  return !isNaN(n) && Number.isInteger(n) && n >= 1990 && n <= currentYear;
}

// ─── Tests: required fields ───────────────────────────────────────────────────

describe("validateRequiredFields", () => {
  it("registro completo é válido", () => {
    const record: MetricRecord = { nome: "João Silva", cargo: "Analista", orgao: "INSS" };
    const { valid } = validateRequiredFields(record);
    expect(valid).toBe(true);
  });

  it("nome ausente torna registro inválido", () => {
    const record: MetricRecord = { cargo: "Analista", orgao: "INSS" };
    const { valid, missing } = validateRequiredFields(record);
    expect(valid).toBe(false);
    expect(missing).toContain("nome");
  });

  it("cargo ausente torna registro inválido", () => {
    const { missing } = validateRequiredFields({ nome: "João", orgao: "INSS" });
    expect(missing).toContain("cargo");
  });

  it("orgao ausente torna registro inválido", () => {
    const { missing } = validateRequiredFields({ nome: "João", cargo: "Analista" });
    expect(missing).toContain("orgao");
  });

  it("registro vazio retorna todos os campos obrigatórios ausentes", () => {
    const { valid, missing } = validateRequiredFields({});
    expect(valid).toBe(false);
    expect(missing).toHaveLength(3);
  });

  it("campo com string em branco é tratado como ausente", () => {
    const record: MetricRecord = { nome: "   ", cargo: "Analista", orgao: "INSS" };
    const { missing } = validateRequiredFields(record);
    expect(missing).toContain("nome");
  });
});

// ─── Tests: numeric metrics ───────────────────────────────────────────────────

describe("validateNumericMetrics", () => {
  it("métricas positivas são válidas", () => {
    const { valid } = validateNumericMetrics({
      horas_dia: 8,
      horas_semana: 40,
      tempo_estudo_meses: 18,
      num_tentativas: 2,
    });
    expect(valid).toBe(true);
  });

  it("campos ausentes são aceitos (opcionais)", () => {
    const { valid } = validateNumericMetrics({});
    expect(valid).toBe(true);
  });

  it("horas_dia negativas são inválidas", () => {
    const { errors } = validateNumericMetrics({ horas_dia: -5 });
    expect(errors).toContain("horas_dia must be a positive number");
  });

  it("zero horas por semana é inválido", () => {
    const { errors } = validateNumericMetrics({ horas_semana: 0 });
    expect(errors).toContain("horas_semana must be a positive number");
  });

  it("valor NaN é inválido", () => {
    const { errors } = validateNumericMetrics({ num_tentativas: NaN });
    expect(errors).toContain("num_tentativas must be a positive number");
  });

  it("múltiplos campos inválidos geram múltiplos erros", () => {
    const { errors } = validateNumericMetrics({ horas_dia: -1, horas_semana: 0 });
    expect(errors.length).toBeGreaterThanOrEqual(2);
  });
});

// ─── Tests: colocacao ─────────────────────────────────────────────────────────

describe("validateColocacao", () => {
  it("colocação 1 é válida", () => {
    expect(validateColocacao(1)).toBe(true);
  });

  it("colocação 150 é válida", () => {
    expect(validateColocacao(150)).toBe(true);
  });

  it("colocação 0 é inválida", () => {
    expect(validateColocacao(0)).toBe(false);
  });

  it("colocação negativa é inválida", () => {
    expect(validateColocacao(-1)).toBe(false);
  });

  it("colocação nula é aceita (opcional)", () => {
    expect(validateColocacao(null)).toBe(true);
  });

  it("colocação decimal é inválida", () => {
    expect(validateColocacao(1.5)).toBe(false);
  });
});

// ─── Tests: ano de início dos estudos ────────────────────────────────────────

describe("validateInicioEstudosAno", () => {
  it("ano 2020 é válido", () => {
    expect(validateInicioEstudosAno(2020)).toBe(true);
  });

  it("ano 1990 é válido (limite inferior)", () => {
    expect(validateInicioEstudosAno(1990)).toBe(true);
  });

  it("ano corrente é válido", () => {
    expect(validateInicioEstudosAno(new Date().getFullYear())).toBe(true);
  });

  it("ano futuro é inválido", () => {
    expect(validateInicioEstudosAno(new Date().getFullYear() + 1)).toBe(false);
  });

  it("ano 1989 é inválido (abaixo do limite)", () => {
    expect(validateInicioEstudosAno(1989)).toBe(false);
  });

  it("valor nulo é aceito (opcional)", () => {
    expect(validateInicioEstudosAno(null)).toBe(true);
  });

  it("string não-numérica é inválida", () => {
    expect(validateInicioEstudosAno("dois mil")).toBe(false);
  });
});
