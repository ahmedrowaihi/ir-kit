/** A slice of a document ready for embedding. */
export interface Chunk {
  text: string;
  /** @minimum 0 */
  index: number;
}

export interface ChunkOptions {
  size?: number;
  strategy: "fixed" | "markdown";
}

export interface RunContext {
  secrets: Record<string, string>;
}

/**
 * Split a document into chunks.
 * @param text The document body
 * @param options How to split
 * @readonly
 */
export function chunk(
  text: string,
  options: ChunkOptions = { strategy: "fixed" },
): Chunk[] {
  return [{ text: `${text}:${options.strategy}`, index: 0 }];
}

/**
 * Embed chunks with a model.
 * @param input.model Embedding model id
 */
export async function embed({
  chunks,
  model = "text-embedding-3-small",
}: {
  chunks: Chunk[];
  model?: string;
}): Promise<{ model: string; vectors: number[][] }> {
  return { model, vectors: chunks.map(() => [0]) };
}

/** Search the index. */
export async function search(
  query: string,
  ctx: RunContext,
  signal?: AbortSignal,
): Promise<Chunk[]> {
  if (signal?.aborted) return [];
  return [{ text: `${query}:${Object.keys(ctx.secrets).length}`, index: 0 }];
}

export const nodes = {
  /** Count characters in a chunk. */
  count: (chunk: import("./tools.js").Chunk): number => chunk.text.length,
  /** Wrap chunks in a page. */
  page: (
    items: import("./tools.js").Page<import("./tools.js").Chunk>,
  ): number => items.items.length,
};

export interface Page<T> {
  items: T[];
  cursor: string;
}

/** Find one chunk. */
export async function find(id: string): Promise<Chunk | undefined> {
  return id ? { text: id, index: 0 } : undefined;
}

/** Tag a document. */
export function tag(id: string, prefix?: string, ...labels: string[]): string {
  return [prefix ?? "", id, ...labels].join(":");
}

/** Look a document up with the caller's credentials. */
export function lookup(ctx: RunContext, id: string): string {
  return `${id}:${ctx.secrets.token}`;
}

/** Describe chunking settings. */
export function configure(
  options: ChunkOptions = { strategy: "markdown" },
): string {
  return options.strategy;
}

/** Rename a document. */
export function rename(id: string, name: string): string {
  return `${id}:${name}`;
}
