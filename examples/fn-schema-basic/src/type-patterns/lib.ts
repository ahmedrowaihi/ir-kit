export interface User {
  id: string;
  name: string;
  age?: number;
  tags: string[];
}

export enum Color {
  Red = "red",
  Blue = "blue",
}

export const config = { retries: 3, mode: "fast" } as const;

export const handlers = {
  a: (options: { n: number }) => options.n,
  b: (options: { s: string }) => options.s,
};

export function makeUser(input: { name: string; age?: number }): User {
  return { id: "1", tags: [], ...input };
}

export const toSlug = (text: string, options: { sep?: string }) =>
  text + (options.sep ?? "");

export async function fetchUser(id: string): Promise<User> {
  return { id, name: "", tags: [] };
}

export function pad(value: string): string;
export function pad(value: number, width: number): string;
export function pad(value: string | number, width = 0): string {
  return String(value).padStart(width);
}

export function join(separator: string, ...parts: number[]): string {
  return parts.join(separator);
}

export namespace Billing {
  export interface Request {
    amount: number;
  }
}

export namespace Search {
  export interface Request {
    query: string;
  }
}

export class Account {
  readonly id: string;
  protected secret = "";
  #token = "";

  constructor(id: string) {
    this.id = id;
  }
}
