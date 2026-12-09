import { Composer, CST, isScalar, Lexer, Parser, visit } from "yaml";
import {
  type ConfigurationInput,
  loadSnapshotConfiguration,
} from "../core/policy/load.ts";
import { parseConfiguration, SchemaError } from "../core/policy/schema.ts";
import type { RepositorySnapshot } from "../core/snapshot.ts";

const utf8 = new TextDecoder("utf-8", { fatal: true });
const maximumDepth = 12;
const unsafeKeys = new Set(["__proto__", "constructor", "prototype", "<<"]);

// Inspect the parser's concrete tree before the composer recurses, resolves
// scalars or checks uniqueness. Individual collections bound that key search.
class YamlError extends Error {}

function inspectDocument(token: CST.Document) {
  let nodes = 0;
  CST.visit(token, (item, path) => {
    for (const prop of [...item.start, ...(item.sep ?? [])]) {
      if (prop.type === "anchor" || prop.type === "tag")
        throw new YamlError("unsupported-yaml-feature");
    }
    for (const node of [item.key, item.value]) {
      if (!node) continue;
      if (++nodes > 1_024) throw new YamlError("node-limit");
      if (node.type === "alias")
        throw new YamlError("unsupported-yaml-feature");
      if (CST.isCollection(node)) {
        if (path.length >= maximumDepth) throw new YamlError("depth-limit");
        if (node.items.length > 64) throw new YamlError("collection-limit");
      }
    }
  });
}

function* boundedTokens(source: string) {
  const parser = new Parser();
  let tokens = 0;
  function* read() {
    for (const lexeme of new Lexer().lex(source)) {
      if (++tokens > 4_096) throw new YamlError("token-limit");
      yield* parser.next(lexeme);
      // The parser also keeps a document and a scalar frame.
      if (parser.stack.length > maximumDepth + 2)
        throw new YamlError("depth-limit");
    }
    yield* parser.end();
  }
  let seenDocument = false;
  for (const token of read()) {
    if (token.type === "directive")
      throw new YamlError("unsupported-yaml-feature");
    if (token.type === "document") {
      if (seenDocument) throw new YamlError("multiple-documents");
      seenDocument = true;
      inspectDocument(token);
    }
    yield token;
  }
}

function parseYaml(source: string): unknown {
  if (
    !/^[\t\n\r -~\u0085\u00a0-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]*$/u.test(
      source,
    )
  )
    throw new YamlError("invalid-yaml-character");
  const composer = new Composer({
    version: "1.2",
    schema: "core",
    resolveKnownTags: false,
    merge: false,
    strict: true,
    uniqueKeys: true,
    prettyErrors: false,
    logLevel: "silent",
  });
  const [document] = [...composer.compose(boundedTokens(source))];
  if (!document || document.errors.length || document.warnings.length)
    throw new YamlError("invalid-yaml");
  visit(document, {
    Pair(_, pair) {
      if (!isScalar(pair.key) || typeof pair.key.value !== "string")
        throw new YamlError("non-string-key");
      if (unsafeKeys.has(pair.key.value)) throw new YamlError("unsafe-key");
    },
    Scalar(_, scalar) {
      // v1 numeric fields are unsigned decimal integers. Reject rounded
      // floats and unsafe integers before passing their JS value to the schema.
      if (
        typeof scalar.value === "number" &&
        (!Number.isSafeInteger(scalar.value) ||
          !/^(0|[1-9][0-9]*)$/.test(scalar.source ?? ""))
      )
        throw new YamlError("invalid-number");
    },
  });
  return document.toJS({ maxAliasCount: 0 });
}

function parseBytes(bytes: Uint8Array) {
  // These upstream debug switches print source text even with silent logging.
  if (process.env.LOG_TOKENS || process.env.LOG_STREAM)
    return { status: "unavailable", reason: "parser-debug-enabled" } as const;
  let source: string;
  try {
    source = utf8.decode(bytes);
  } catch {
    return { status: "invalid", reason: "invalid-utf8" } as const;
  }
  try {
    return {
      status: "loaded",
      configuration: parseConfiguration(parseYaml(source)),
    } as const;
  } catch (error) {
    const reason =
      error instanceof YamlError || error instanceof SchemaError
        ? error.message
        : "invalid-yaml";
    return { status: "invalid", reason } as const;
  }
}

export function loadConfiguration(
  snapshot: RepositorySnapshot,
): ConfigurationInput {
  return loadSnapshotConfiguration(snapshot, parseBytes);
}
