import { type JSDoc, Node } from "ts-morph";
import type { JSDocInfo } from "../core/index.js";

export function parseJsDoc(docs: JSDoc[]): JSDocInfo | undefined {
  if (docs.length === 0) return undefined;
  const tags: Record<string, string | true> = {};
  const params: Record<string, string> = {};
  const descriptionParts: string[] = [];

  for (const doc of docs) {
    const desc = doc.getDescription().trim();
    if (desc) descriptionParts.push(desc);
    for (const tag of doc.getTags()) {
      const name = tag.getTagName();
      const value = tag.getCommentText()?.trim();
      if (Node.isJSDocParameterTag(tag) && value) {
        params[tag.getName()] = value.replace(/^-\s*/, "");
      }
      tags[name] = value && value.length > 0 ? value : true;
    }
  }

  const description = descriptionParts.join("\n").trim();
  return {
    description: description.length > 0 ? description : undefined,
    tags,
    params: Object.keys(params).length > 0 ? params : undefined,
  };
}
