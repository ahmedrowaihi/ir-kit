/** OpenAI's hosted embedding models. */
export interface OpenAIOptions {
  /** The embedding model. */
  model: "text-embedding-3-small" | "text-embedding-3-large";
  /** An OpenAI-compatible endpoint. */
  baseURL?: string;
}

export function openai(options: OpenAIOptions): string {
  return options.model;
}

export function ollama(options: {
  /** The model pulled into Ollama. */
  model: string;
  host?: string;
}): string {
  return options.model;
}

export function hashing(options: { dimensions?: number } = {}): string {
  return String(options.dimensions ?? 256);
}
