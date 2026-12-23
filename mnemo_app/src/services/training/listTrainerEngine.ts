import type { RandomSource, TrainingSnapshot, TrainingSource } from "../../types/training";
import { mnemonicComparisonKey } from "./mnemonicCompletion";
import { phoneticQuestions } from "./phoneticQuestions";
import { shuffled } from "./random";

type Answer = Readonly<{ value: string; exactSpelling?: boolean; code?: boolean; description?: string }>;
type InputKind = "numeric" | "exact" | "code" | "mnemonic";
export type LetterOptionDetails = Readonly<{ name: string; sourceName: string }>;

export type RecallQuestion = Readonly<{
  id: string;
  source: TrainingSource;
  prompt: string;
  sources?: readonly TrainingSource[];
  following?: readonly RecallQuestion[];
  description?: string;
  answers: readonly Answer[];
} & ({ kind: "choice"; options: readonly string[]; optionDetails?: Readonly<Record<string, LetterOptionDetails>>; phonetic?: boolean } | { kind: InputKind })>;

// Keep the displayed mnemonic intact. The comparison key prevents visually
// equivalent answers (including Unicode equivalents) appearing twice.
function mnemonicKey(word: string): string {
  return mnemonicComparisonKey(word.replace(/\p{Cf}/gu, "").trim().replace(/\s+/g, " "));
}

function usableEntries(source: TrainingSource) {
  return source.entries.filter(entry => entry.value.length > 0 && entry.mnemonics.some(mnemonicKey));
}

function choicePool(source: TrainingSource) {
  const entries = usableEntries(source);
  const byValue = new Map<string, Map<string, string>>();
  const all = new Map<string, string>();
  for (const entry of entries) {
    const valid = byValue.get(entry.value) ?? new Map<string, string>();
    for (const word of entry.mnemonics) {
      const key = mnemonicKey(word);
      if (!key) continue;
      if (!valid.has(key)) valid.set(key, word);
      if (!all.has(key)) all.set(key, word);
    }
    byValue.set(entry.value, valid);
  }
  return { all, byValue, entries: entries.filter(entry => all.size - byValue.get(entry.value)!.size >= 3) };
}

function reverseGroups(sources: readonly TrainingSource[]) {
  const groups = new Map<string, { answers: Map<string, Answer>; sources: Set<TrainingSource> }>();
  for (const source of sources) for (const entry of usableEntries(source)) {
    for (const prompt of entry.mnemonics.filter(mnemonicKey)) {
      const group = groups.get(prompt) ?? { answers: new Map<string, Answer>(), sources: new Set<TrainingSource>() };
      group.sources.add(source);
      if (!group.answers.has(entry.value)) group.answers.set(entry.value, { value: entry.value, description: entry.description,
        code: source.kind === "regular" && source.subtype === "codingSyntax" });
      groups.set(prompt, group);
    }
  }
  return groups;
}

export function recallAvailability(source: TrainingSource) {
  const entries = source.category === "letters" ? usableEntries(source) : choicePool(source).entries;
  return { forward: new Set(entries.map(entry => entry.value)).size, reverse: reverseGroups([source]).size };
}

export function reverseCount(sources: readonly TrainingSource[]) {
  return reverseGroups(sources).size;
}

export function createRecallQuestions(snapshot: TrainingSnapshot, random: RandomSource = Math.random): RecallQuestion[] {
  const { sources, configuration, phonetic } = snapshot;
  const pool = phonetic ? phoneticQuestions(sources, random)
    : configuration.direction === "forward" ? sources.flatMap(source => forwardGroups(source, random))
    : Array.from(reverseGroups(sources), ([prompt, group]): RecallQuestion => {
      const owners = [...group.sources];
      const kind = owners.some(s => s.kind === "regular" && s.subtype === "codingSyntax") ? "code"
        : owners.every(s => s.category === "numbers" || s.kind === "major") ? "numeric" : "exact";
      return { id: JSON.stringify([owners.map(s => s.id), prompt]), source: owners[0], sources: owners,
        kind, prompt, answers: [...group.answers.values()] };
    });
  const ordered = configuration.order === "random" ? shuffled(pool, random) : pool;
  return configuration.scope === "all" ? ordered : ordered.slice(0, configuration.scope);
}

function forwardGroups(source: TrainingSource, random: RandomSource): RecallQuestion[] {
  const pool = source.category === "letters" ? undefined : choicePool(source);
  const words = new Map<string, Set<string>>();
  const groups: RecallQuestion[] = [];
  const entries = pool?.entries ?? usableEntries(source);
  for (const entry of entries) {
    const valid = words.get(entry.value) ?? new Set<string>();
    for (const word of entry.mnemonics.filter(mnemonicKey)) valid.add(word);
    words.set(entry.value, valid);
  }
  for (const entry of entries) {
    const valid = words.get(entry.value);
    if (!valid) continue;
    words.delete(entry.value);
    const base = { id: JSON.stringify([source.id, entry.id]), source, prompt: entry.value, description: entry.description };
    const answers = [...valid].map(value => ({
      value, exactSpelling: [...valid].some(other => other !== value && mnemonicComparisonKey(other) === mnemonicComparisonKey(value)),
    }));
    if (!pool) {
      groups.push({ ...base, kind: "mnemonic", answers });
      continue;
    }
    const excluded = pool.byValue.get(entry.value)!;
    const others = [...pool.all].filter(([key]) => !excluded.has(key)).map(([, word]) => word);
    const [first, ...following] = answers.map((answer): RecallQuestion => ({
      ...base, kind: "choice", answers: [answer],
      options: shuffled([answer.value, ...shuffled(others, random).slice(0, 3)], random),
    }));
    groups.push({ ...first, following });
  }
  return groups;
}

export function matchesRecallAnswer(question: RecallQuestion, input: string): boolean {
  if (question.kind === "mnemonic") {
    const key = mnemonicComparisonKey(input);
    return question.answers.some(answer => answer.exactSpelling ? answer.value === input : mnemonicComparisonKey(answer.value) === key);
  }
  if (question.kind === "numeric" && !/^[0-9]+$/.test(input)) return false;
  if (question.kind === "code") {
    const lineEndings = (value: string) => value.replace(/\r\n?/g, "\n");
    return question.answers.some(answer => answer.code === false ? answer.value === input : lineEndings(answer.value) === lineEndings(input));
  }
  return question.answers.some(answer => answer.value === input);
}

export type RecallSession = Readonly<{
  questions: readonly RecallQuestion[];
  partial?: RecallQuestion;
  progress: number;
  hints: number;
  assisted: number;
  hint?: string;
  aided?: boolean;
  missed: readonly RecallQuestion[];
  index: number;
  phase: "first" | "repeat" | "summary";
  feedback?: "incorrect" | "revealed";
  attempt: number;
  retryAttempts: number;
  retryCorrect: number;
  correct: number;
  repeated: number;
  repeatCorrect: number;
  startedAt: number;
  finishedAt?: number;
  repeatIncorrect: boolean;
}>;

export function startRecall(questions: readonly RecallQuestion[], repeatIncorrect: boolean, now: number): RecallSession {
  return {
    questions, progress: 0, hints: 0, assisted: 0, missed: [], index: 0, phase: questions.length ? "first" : "summary",
    attempt: 0, retryAttempts: 0, retryCorrect: 0, correct: 0, repeated: 0, repeatCorrect: 0, startedAt: now,
    finishedAt: questions.length ? undefined : now, repeatIncorrect,
  };
}

export function finishRepetition(session: RecallSession, now: number): RecallSession {
  return session.phase === "repeat" ? { ...session, phase: "summary", finishedAt: now } : session;
}

export function currentQuestion(session: RecallSession) {
  return session.partial ?? (session.phase === "repeat" ? session.missed : session.questions)[session.index];
}

export function mnemonicHint(question: RecallQuestion, input: string) {
  const second = question.source.category === "letters" && question.source.subtype !== "specialCharacters";
  const prefix = mnemonicComparisonKey(input);
  const candidates = question.answers.map(({ value }) => ({
    matches: mnemonicComparisonKey(value).startsWith(prefix),
    letter: value.normalize("NFC").match(/\p{L}\p{M}*/gu)?.[second ? 1 : 0],
  })).filter(item => item.letter);
  return { second, letter: (candidates.find(item => item.matches) ?? candidates[0])?.letter };
}

export function submitRecallAnswer(session: RecallSession, input: string, now: number): RecallSession {
  if (session.feedback === "revealed" || session.phase === "summary") return session;
  const question = currentQuestion(session);
  if (question.kind === "choice" && !question.options.includes(input)) return session;
  if (session.feedback === "incorrect") session = retryRecall(session);
  const correct = matchesRecallAnswer(question, input);
  if (correct) {
    const [following, ...rest] = question.following ?? [];
    const matched = question.answers.find(answer => answer.value === input) ??
      question.answers.find(answer => matchesRecallAnswer({ ...question, answers: [answer] }, input));
    const remaining = question.answers.filter(answer => answer !== matched);
    const partial = following ? { ...following, following: rest }
      : remaining.length ? { ...question, answers: remaining } : undefined;
    if (partial) return { ...session, partial, progress: session.progress + 1, hint: undefined };
  }
  const unaided = correct && !session.aided;
  const assisted = session.assisted + Number(correct && session.aided);
  let next = session;
  if (session.attempt > 0) {
    next = { ...session, assisted, retryAttempts: session.retryAttempts + 1, retryCorrect: session.retryCorrect + Number(unaided) };
  } else if (session.phase === "repeat") {
    next = { ...session, assisted, repeated: session.repeated + 1, repeatCorrect: session.repeatCorrect + Number(unaided) };
  } else {
    next = correct ? { ...session, correct: session.correct + Number(unaided), assisted }
      : { ...session, missed: [...session.missed, session.questions[session.index]] };
  }
  return correct ? advanceRecall(next, now) : { ...next, feedback: "incorrect" };
}

export function retryRecall(session: RecallSession): RecallSession {
  return session.feedback ? { ...session, attempt: session.attempt + 1, feedback: undefined } : session;
}

export function revealRecallAnswer(session: RecallSession): RecallSession {
  return session.feedback === "incorrect" ? { ...session, feedback: "revealed" } : session;
}

export function nextRecall(session: RecallSession, now: number): RecallSession {
  return session.feedback === "revealed" && session.phase !== "summary" ? advanceRecall(session, now) : session;
}

function advanceRecall(session: RecallSession, now: number): RecallSession {
  const next = { ...session, index: session.index + 1, partial: undefined, progress: 0, hint: undefined, aided: false, attempt: 0, feedback: undefined };
  if (session.phase === "repeat") return next.index < next.missed.length ? next : finishRepetition(next, now);
  if (next.index < next.questions.length) return next;
  if (next.repeatIncorrect && next.missed.length) return { ...next, phase: "repeat", index: 0 };
  return { ...next, phase: "summary", finishedAt: now };
}
