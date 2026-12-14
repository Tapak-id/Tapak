export type StageKey = "safety" | "health" | "comfort";
export type StageStatus = "planned" | "funded" | "in_progress" | "verified";

export type Stage = {
  key: StageKey;
  order: 1 | 2 | 3;
  title: string;
  standard: string;
  description: string;
  costIdr: number;
  status: StageStatus;
};

export type Finding = {
  id: string;
  label: string;
  stage: StageKey;
  confidence: number;
  structural: boolean;
};

export type Consent = {
  funder: string;
  grantedAt: string;
  expiresAt: string;
  revoked: boolean;
};

export type HistoryEntry = {
  id: string;
  at: string;
  title: string;
  detail: string;
  actor: string;
};

export type House = {
  id: string;
  ownerAlias: string;
  area: string;
  sizeM2: number;
  tenure: string;
  stages: Stage[];
  findings: Finding[];
  consents: Consent[];
  history: HistoryEntry[];
};

export type Household = {
  id: string;
  alias: string;
  area: string;
  priority: "tinggi" | "sedang" | "rendah";
  recordComplete: boolean;
  tenureCleared: boolean;
  stage1CostIdr: number;
  totalCostIdr: number;
};

export type Program = {
  id: string;
  name: string;
  funder: string;
  budgetIdr: number;
  usedIdr: number;
  criteria: string[];
};
