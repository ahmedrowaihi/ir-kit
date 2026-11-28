import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export interface RuntimeFile {
  name: string;
  content: string;
}

const RUNTIME_DIR = fileURLToPath(
  new URL("../../../../../runtime/java/", import.meta.url),
);

const FILES = [
  "APIClient.java",
  "APIError.java",
  "APIInterceptors.java",
  "APIKeyLocation.java",
  "APIResult.java",
  "Auth.java",
  "QueryStyle.java",
  "RequestOptions.java",
  "URLEncoding.java",
];

export function buildRuntimeFiles(
  opts: { hasMultipart: boolean; hasOneOf?: boolean },
  pkg: string,
): RuntimeFile[] {
  const names = [
    ...FILES,
    ...(opts.hasMultipart ? ["MultipartFormBody.java"] : []),
    ...(opts.hasOneOf ? ["OneOf.java"] : []),
  ];
  return names.map((name) => ({
    name,
    content: readFileSync(`${RUNTIME_DIR}${name}`, "utf8").replace(
      /^package [\w.]+;/m,
      `package ${pkg};`,
    ),
  }));
}
