export interface ParsedService {
  name: string;
  image: string;
  repository: string;
  tag: string | null;
}

export interface GateClaim {
  quote: string;
  source_text?: string;
}

export interface GateResult {
  accepted: GateClaim[];
  dropped: number;
}

export interface CheckCard {
  service: string;
  image: string;
  repository: string;
  pinned: string | null;
  repo: string | null;
  status: "uncached" | "unpinned" | "none" | "weak" | "finding" | "dispute";
  message: string | null;
  confirmed_count: number;
  weak_count: number;
  count_label: string | null;
  confirmed: Array<Record<string, unknown>>;
  weak: Array<Record<string, unknown>>;
  drop_count: number;
}

export interface CheckResult {
  error?: string;
  bad_input?: boolean;
  as_of: string;
  mode?: string;
  quote_rule: string;
  summary?: {
    services: number;
    confirmed_cards: number;
    weak_only_cards: number;
    cards_with_reports: number;
    drop_count: number;
    text: string;
    nothing_reported: boolean;
  };
  drop_count?: number;
  cards?: CheckCard[];
}

export function normalizeWhitespace(text: string): string;
export function quoteMatches(sourceText: string, quote: string): boolean;
export function gateClaims(sourceText: string, claims: GateClaim[]): GateResult;
export function compareVersions(a: string, b: string): number;
export function parseImage(image: string): { repository: string; tag: string | null };
export function parseCompose(text: string): { error?: string; services: ParsedService[] };
export function runCheck(composeText: string, options?: { store?: unknown }): CheckResult;
export function summarizeCards(cards: CheckCard[], asOf?: string): {
  as_of: string;
  summary: {
    services: number;
    confirmed_cards: number;
    weak_only_cards: number;
    cards_with_reports: number;
    drop_count: number;
    text: string;
    nothing_reported: boolean;
  };
  drop_count: number;
};
export function sortByRisk<T extends CheckCard>(cards: T[]): T[];
export function composeHash(composeText: string): string;
export const AS_OF: string;
export const QUOTE_RULE: string;
export const BAD_INPUT_MESSAGE: string;
