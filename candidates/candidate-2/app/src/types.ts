// Types mirroring the /api/check response (server/lib/check.mjs).
export interface QuoteSide {
  quote: string;
  quoteKind?: string;
  account?: string;
  role?: string;
  url?: string;
  link?: string;
  note?: string;
  closeState?: string;
  text?: string;
}

export interface CardReport {
  id: string;
  source: string;
  title: string;
  reporter: string;
  affectedVersion: string;
  classification: string;
  rendered: 'finding' | 'disputed' | 'weak-signal';
  symptom: string | null;
  quote: string;
  quoteKind: string;
  countLabel: string;
  countedAccounts: string[];
  confirmations: QuoteSide[];
  related: QuoteSide[];
  sides: { reporter: QuoteSide; maintainer: QuoteSide } | null;
  verdict: QuoteSide;
}

export interface ReleaseNotes {
  url: string;
  tag: string;
  words: number;
  excerpt: string | null;
  evidence: string;
}

export interface ServiceCard {
  service: string;
  image: string;
  pinnedTag: string;
  repo: string;
  known: boolean;
  coveredUntil?: string;
  noReportsForUpgrade: boolean;
  message: string | null;
  countLabel?: string;
  symptom?: string | null;
  findings: CardReport[];
  weakSignals: CardReport[];
  releaseNotes: ReleaseNotes | null;
  rePin: string | null;
  dataSource?: 'cached' | 'live';
}

export interface CheckResult {
  asOf: string;
  dataSource: 'cached' | 'live';
  cachedAsOf?: string;
  liveCheckedAt?: string;
  liveError?: string;
  summary: { services: number; withReports: number };
  cards: ServiceCard[];
  drops: { source: string; reason: string }[];
  quoteRule: string;
  llm?: { configured: boolean; model?: string; classified: number };
}
