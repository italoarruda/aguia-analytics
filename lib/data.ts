import type { Candidate } from "./types";
import rawData from "@/public/data/candidates.json";

export function getCandidates(): Candidate[] {
  return rawData as Candidate[];
}

export function filterCandidates(
  candidates: Candidate[],
  filters: {
    estado?: string;
    orgao?: string;
    cargo?: string;
    sexo?: string;
    modalidade?: string;
  }
): Candidate[] {
  return candidates.filter((c) => {
    if (filters.estado && filters.estado !== "todos" && c.estado !== filters.estado) return false;
    if (filters.orgao && filters.orgao !== "todos" && c.orgao !== filters.orgao) return false;
    if (filters.cargo && filters.cargo !== "todos" && c.cargo !== filters.cargo) return false;
    if (filters.sexo && filters.sexo !== "todos" && c.sexo !== filters.sexo) return false;
    if (filters.modalidade && filters.modalidade !== "todos" && c.modalidade !== filters.modalidade) return false;
    return true;
  });
}

export function getUniqueValues(candidates: Candidate[], key: keyof Candidate): string[] {
  const set = new Set<string>();
  for (const c of candidates) {
    const v = c[key];
    if (v && typeof v === "string") set.add(v);
  }
  return Array.from(set).sort();
}
