export type Person = 'Gonza' | 'Anita' | 'Los dos';

export type MonthIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

export type NavTab = 'recap' | 'goals' | 'trips' | 'wishes' | 'games';

export type AwardKey = 'bestTrip' | 'bestFood' | 'funniestMoment' | 'biggestPride';

export interface AwardEntry {
  title: string;
  detail: string;
  isSample?: boolean;
  updatedAt?: number;
}

export interface RecapMoment {
  id: string;
  month: MonthIndex;
  title: string;
  note: string;
  suggestedBy: Person;
  isSample?: boolean;
  updatedAt?: number;
}

export interface RecapReflections {
  grateful: string;
  learned: string;
  leaveBehind: string;
  isSample?: boolean;
  gratefulUpdatedAt?: number;
  learnedUpdatedAt?: number;
  leaveBehindUpdatedAt?: number;
}

export interface Recap2026State {
  awards: Record<AwardKey, AwardEntry>;
  moments: RecapMoment[];
  reflections: RecapReflections;
}

export type GoalCategory =
  | 'personal_chamba'
  | 'salud'
  | 'relacion'
  | 'familia'
  | 'social'
  | 'finanzas';

export type GoalPriority = 'clave' | 'importante' | 'ojala';

export type GoalQuarter = 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'Todo el año';

export interface GoalItem {
  id: string;
  category: GoalCategory;
  title: string;
  firstStep: string;
  owner: Person;
  priority: GoalPriority;
  quarter: GoalQuarter;
  completed: boolean;
  order: number;
  isSample?: boolean;
  updatedAt?: number;
}

export type TripType =
  | 'Escapada finde'
  | 'Viaje grande'
  | 'Visita familiar'
  | 'Playa / Relax';

export type TripStatus = 'confirmado' | 'evaluacion' | 'suenos';

export interface TripItem {
  id: string;
  destination: string;
  months: MonthIndex[];
  dateRange?: string;
  travelers?: Person;
  days: number;
  type: TripType;
  budgetUsd: number;
  status: TripStatus;
  notes: string;
  isSample?: boolean;
  updatedAt?: number;
}

export interface MonthAnchor {
  month: MonthIndex;
  label: string;
  isSpecial: boolean;
  isSample?: boolean;
  updatedAt?: number;
}

export type WishCategory =
  | 'Amor'
  | 'Viajes'
  | 'Familia'
  | 'Chamba'
  | 'Salud'
  | 'Depa & Hogar'
  | 'Sueño loco';

export interface WishStar {
  id: string;
  text: string;
  author: Person;
  category: WishCategory;
  createdAt: string;
  x: number;
  y: number;
  rotation: number;
  scale: number;
  isSample?: boolean;
  updatedAt?: number;
}

export type RuletaDeckKey =
  | 'pelicula'
  | 'bebida_piqueo'
  | 'plan_navidad'
  | 'pregunta';

export interface RuletaDeck {
  key: RuletaDeckKey;
  label: string;
  emoji: string;
  items: string[];
}

export interface TriviaQuestion {
  id: string;
  prompt: string;
  isSample?: boolean;
  updatedAt?: number;
}

export type TriviaOutcome = 'match' | 'gonza' | 'anita' | 'laugh';

export interface TriviaAnswerRecord {
  questionId: string;
  gonzaAnswer: string;
  anitaAnswer: string;
  gonzaLocked: boolean;
  anitaLocked: boolean;
  revealed: boolean;
  outcome?: TriviaOutcome;
}

export interface TriviaSessionState {
  currentIndex: number;
  records: Record<string, TriviaAnswerRecord>;
  finished: boolean;
}

export interface AmbienteSettings {
  snowEnabled: boolean;
  fireplaceEnabled: boolean;
  chimesEnabled: boolean;
  volume: number;
  muted: boolean;
  fogataMode: boolean;
}

export interface PlanState {
  schemaVersion: number;
  updatedAt: string;
  envelopeOpened: boolean;
  coupleNames?: [string, string];
  recap: Recap2026State;
  goals: GoalItem[];
  trips: TripItem[];
  monthAnchors: Record<MonthIndex, MonthAnchor>;
  wishes: WishStar[];
  ruletaDecks: Record<RuletaDeckKey, RuletaDeck>;
  triviaQuestions: TriviaQuestion[];
  triviaSession: TriviaSessionState;
  ambiente: AmbienteSettings;
}
