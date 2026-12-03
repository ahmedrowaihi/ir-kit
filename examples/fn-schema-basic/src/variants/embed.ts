import * as models from "./models.js";

/** One variant per export of `models`, keyed by its name and taking its options. */
export type Variants<R extends Record<string, (options: never) => unknown>> = {
  [K in keyof R]: { kind: K } & Parameters<R[K]>[0];
}[keyof R];

export type EmbeddingModel = Variants<typeof models>;

/**
 * Names the model a variant selects.
 * @param model which model to embed with
 */
export function describe(model: EmbeddingModel): string {
  switch (model.kind) {
    case "openai":
      return models.openai(model);
    case "ollama":
      return models.ollama(model);
    case "hashing":
      return models.hashing(model);
  }
}

/**
 * The options `ollama` takes.
 * @param options Ollama options
 */
export function ollamaOptions(
  options: Parameters<typeof models.ollama>[0],
): string {
  return options.model;
}
