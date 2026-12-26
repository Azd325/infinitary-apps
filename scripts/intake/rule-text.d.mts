export function quotedPrompt(page: string): string[];
export function ruleHash(lines: readonly string[]): string;
export function ruleText(page: string): { text: string; named: string | null; hash: string };
export function pageDirections(page: string): Map<string, number>;
export function directionMismatches(page: string, carried: string): string[];
