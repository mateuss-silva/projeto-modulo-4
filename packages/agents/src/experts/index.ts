import type { ChangedFile } from '../types';

/** Declarative expert definition. Adding an expert = adding one of these (see /add-expert). */
export interface Expert {
  name: string;
  /** Weaviate `category` used to fetch guidelines. */
  category: string;
  appliesTo(file: ChangedFile): boolean;
  /** What this expert looks for; used both in the prompt and as the RAG query prefix. */
  focus: string;
}

const isCode = (p: string) => /\.(ts|tsx|js|jsx|mjs|cjs|py|go|java|kt|rb|php|cs)$/.test(p);
const isTest = (p: string) => /(\.spec|\.test)\.[jt]sx?$|__tests__\//.test(p);

export const securityExpert: Expert = {
  name: 'security',
  category: 'security',
  appliesTo: (f) => isCode(f.path) || /\.(ya?ml|json|env|sql|dockerfile)$/i.test(f.path) || /Dockerfile$/.test(f.path),
  focus:
    'security vulnerabilities: injection (SQL/command), XSS, hardcoded secrets, missing input validation, insecure crypto or comparisons, authz gaps',
};

export const performanceExpert: Expert = {
  name: 'performance',
  category: 'performance',
  appliesTo: (f) => isCode(f.path) && !isTest(f.path),
  focus: 'performance problems: N+1 queries, sequential awaits in loops, unbounded queries without pagination, heavy work in request path',
};

export const architectureExpert: Expert = {
  name: 'architecture',
  category: 'architecture',
  appliesTo: (f) => isCode(f.path),
  focus: 'architecture and clean code: framework leaking into domain, long functions, poor names, swallowed errors, duplication',
};

export const testsExpert: Expert = {
  name: 'tests',
  category: 'tests',
  appliesTo: (f) => isCode(f.path),
  focus: 'testing: new logic without tests, non-deterministic tests, tests without meaningful assertions, poor test names',
};

export const defaultExperts: Expert[] = [securityExpert, performanceExpert, architectureExpert, testsExpert];
