export interface Candidate {
  // from filename
  nome: string;
  sexo: "M" | "F";
  colocacao: number | null;
  cargo: string;
  orgao: string;
  estado: string;
  modalidade: "ampla" | "cotas" | "negro" | "pcd";
  arquivo: string;
  // from LLM (may be absent if not yet extracted)
  profissao_anterior?: string | null;
  estado_civil?: string | null;
  tem_filhos?: boolean;
  num_filhos?: number | null;
  inicio_estudos_ano?: number | null;
  tempo_estudo_meses?: number | null;
  num_tentativas?: number | null;
  tentativas_anteriores?: string[];
  metodo_questoes?: string | null;
  usa_anki?: boolean;
  usa_chatgpt?: boolean;
  usa_resumo_proprio?: boolean;
  deletou_redes_sociais?: boolean;
  periodo_estudo?: string | null;
  horas_dia?: number | null;
  horas_semana?: number | null;
  plataformas_curso?: string[];
  plataformas_questoes?: string[];
  features_plataforma?: string[];
  usa_camicaz?: boolean;
  disciplinas_fortes?: string[];
  disciplinas_fracas?: string[];
  desafios?: string[];
  mencionou_desistencia?: boolean;
  recomendou_plataforma?: boolean;
  sentimento_geral?: string | null;
}
