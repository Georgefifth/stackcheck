export interface Quote {
  text: string;
  kind: string;
  source: string;
  user?: string;
}

export interface VerdictQuote {
  text: string;
  kind: string;
  source: string;
  user?: string;
}

export interface Verdict {
  kind: "none" | "closed" | "rejected" | "dispute";
  line: string;
  source?: string;
  state?: string;
  state_reason?: string | null;
  labels?: string[];
  quote?: VerdictQuote | null;
  reporter?: { quote: VerdictQuote };
  maintainer?: { quote: VerdictQuote };
}

export interface ReleaseNotes {
  tag: string;
  name: string;
  word_count: number;
  body: string;
  source: string;
  flag: boolean;
}

export interface Report {
  id: string;
  service: string;
  issue: {
    number: number;
    url: string;
    title: string;
    author?: string;
    created_at?: string;
    state?: string;
    state_reason?: string | null;
    labels?: string[];
  };
  quote: Quote;
  supporting_quotes: Quote[];
  related: Array<{ quote: Quote; note: string }>;
  affected_version: string;
  count: number;
  count_label: string;
  symptom: string;
  classification: "finding" | "dispute" | "weak";
  verdict: Verdict;
  re_pin: string | null;
  pin_image?: string | null;
  release_notes: ReleaseNotes | null;
  live_verified?: boolean;
}

export interface Card {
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
  confirmed: Report[];
  weak: Report[];
  drop_count: number;
}

export interface CheckResult {
  error?: string;
  bad_input?: boolean;
  as_of: string;
  mode?: "cached" | "live";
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
  cards?: Card[];
  live_checked_at?: string;
  live_label?: string;
  token_error?: string;
}
