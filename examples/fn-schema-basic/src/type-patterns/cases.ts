import * as lib from "./lib.js";
import {
  type Account,
  type Billing,
  type Color,
  config,
  fetchUser,
  handlers,
  join,
  makeUser,
  pad,
  type Search,
  toSlug,
  type User,
} from "./lib.js";

type Variants<R extends Record<string, (options: never) => unknown>> = {
  [K in keyof R & string]: { kind: K } & Parameters<R[K]>[0];
}[keyof R & string];
type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};
type FirstArg<T> = T extends (arg: infer A) => unknown ? A : never;

export const pick = (x: Pick<User, "id" | "name">) => x;
export const omit = (x: Omit<User, "tags">) => x;
export const partial = (x: Partial<User>) => x;
export const required = (x: Required<User>) => x;
export const record = (x: Record<"a" | "b", number>) => x;
export const parametersOfFunction = (x: Parameters<typeof makeUser>[0]) => x;
export const parametersOfArrow = (x: Parameters<typeof toSlug>[1]) => x;
export const parametersOfNamespace = (x: Parameters<typeof lib.makeUser>[0]) =>
  x;
export const parametersOfOverload = (x: Parameters<typeof pad>) => x;
export const parametersWithRest = (x: Parameters<typeof join>) => x;
export const constructorParameters = (
  x: ConstructorParameters<typeof Date>[0],
) => x;
export const returnType = (x: ReturnType<typeof makeUser>) => x;
export const awaitedReturnType = (x: Awaited<ReturnType<typeof fetchUser>>) =>
  x;
export const inferredReturnType = (x: ReturnType<typeof toSlug>) => x;
export const typeofConst = (x: typeof config) => x;
export const constValues = (x: (typeof config)[keyof typeof config]) => x;
export const variantsOfNamespace = (x: Variants<typeof lib.handlers>) => x;
export const variantsOfObject = (x: Variants<typeof handlers>) => x;
export const keysOfObject = (x: keyof typeof handlers) => x;
export const template = (x: `user-${string}`) => x;
export const templateUnion = (x: `${"get" | "set"}-${"a" | "b"}`) => x;
export const uppercase = (x: Uppercase<"ab" | "cd">) => x;
export const conditionalInfer = (x: FirstArg<typeof makeUser>) => x;
export const deepPartial = (x: DeepPartial<Pick<User, "id">>) => x;
export const enumType = (x: Color) => x;
export const keyOf = (x: keyof User) => x;
export const indexedAccess = (x: User["tags"]) => x;
export const extract = (x: Extract<"a" | "b" | 1, string>) => x;
export const exclude = (x: Exclude<keyof User, "id">) => x;
export const namedTuple = (x: [name: string, age?: number]) => x;
export const readonlyArray = (x: readonly string[]) => x;
export const remappedKeys = (
  x: { [K in keyof Pick<User, "id" | "age"> as `user_${K}`]: User[K] },
) => x;
export const emptyParameters = (x: Parameters<() => void>) => x;
export const templateRecord = (x: Record<`user-${string}`, number>) => x;
export const numericTemplate = (x: `v${number}`) => x;
export const classInstance = (x: Account) => x;
export const billingRequest = (x: Billing.Request) => x;
export const searchRequest = (x: Search.Request) => x;
export const numberIndex = (x: {
  [i: number]: number;
  [k: string]: string | number;
}) => x;
export const caseKeys = (
  x: Record<`x-${Uppercase<string>}`, number> &
    Record<`x-${Lowercase<string>}`, string>,
) => x;
export const bigintTemplate = (x: `id-${bigint}`) => x;
