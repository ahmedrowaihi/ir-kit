import { Project as TsMorphProject } from "ts-morph";
import type {
  Extractor,
  ExtractorInitOptions,
  ExtractorInstance,
  FunctionInfo,
  ResolvedFilter,
  ResolvedSchemaOptions,
  ResolvedSignatureOptions,
  SignaturePair,
} from "../core/index.js";
import { type DiscoveredFunction, discoverFunctions } from "./discover.js";
import { buildSchemas, SignatureSkipped } from "./schema.js";
import { DefinitionNames } from "./type-schema.js";

const TS_EXTENSIONS = [".ts", ".tsx", ".mts", ".cts"] as const;

export interface TypescriptExtractorOptions {
  /** Path to tsconfig.json. Default: nearest tsconfig from cwd. */
  tsConfigPath?: string;
  /** Override compiler options (merged on top of tsconfig). */
  compilerOptions?: Record<string, unknown>;
}

export function typescript(
  options: TypescriptExtractorOptions = {},
): Extractor {
  return {
    extensions: TS_EXTENSIONS,
    language: "typescript",
    async init(initOpts: ExtractorInitOptions): Promise<ExtractorInstance> {
      const project = createTsMorphProject(options, initOpts);
      let names = new DefinitionNames();

      return {
        async discover(
          files: readonly string[],
          _filter: ResolvedFilter,
        ): Promise<FunctionInfo[]> {
          ensureFilesLoaded(project, files);
          return discoverFunctions(project, files);
        },
        async toSchemas(
          fn: FunctionInfo,
          opts: ResolvedSignatureOptions & ResolvedSchemaOptions,
        ): Promise<SignaturePair> {
          const discovered = fn as DiscoveredFunction;
          if (
            !discovered.sourceFilePath ||
            !discovered.resolvedParameters ||
            !discovered.resolveReturnType
          ) {
            throw new Error(
              "fn-schema-typescript: received a FunctionInfo not produced by this extractor",
            );
          }
          try {
            return buildSchemas(discovered, {
              project,
              signature: pickSignature(opts),
              schema: pickSchema(opts),
              typeMappers: opts.typeMappers,
              names,
            });
          } catch (err) {
            if (err instanceof SignatureSkipped) {
              const wrapped = new Error(err.message);
              wrapped.name = "SignatureSkipped";
              throw wrapped;
            }
            throw err;
          }
        },
        startExtract(): void {
          names = new DefinitionNames();
        },
        refresh(files: readonly string[]): void {
          for (const f of files) {
            const sf = project.getSourceFile(f);
            if (sf) sf.refreshFromFileSystemSync();
          }
        },
        dispose(): void {
          // ts-morph holds no external handles.
        },
      };
    },
  };
}

function createTsMorphProject(
  opts: TypescriptExtractorOptions,
  init: ExtractorInitOptions,
): TsMorphProject {
  const tsConfigFilePath = opts.tsConfigPath ?? init.tsConfigPath;
  return new TsMorphProject({
    tsConfigFilePath,
    skipAddingFilesFromTsConfig: tsConfigFilePath ? false : true,
    skipFileDependencyResolution: false,
    // Without strict null checks the checker erases `null` and `undefined` from unions.
    compilerOptions: {
      ...opts.compilerOptions,
      strictNullChecks: true,
    } as never,
  });
}

function ensureFilesLoaded(
  project: TsMorphProject,
  files: readonly string[],
): void {
  for (const f of files) {
    if (!project.getSourceFile(f)) {
      project.addSourceFileAtPathIfExists(f);
    }
  }
}

function pickSignature(
  opts: ResolvedSignatureOptions & ResolvedSchemaOptions,
): ResolvedSignatureOptions {
  return {
    parameters: opts.parameters,
    unwrapPromise: opts.unwrapPromise,
    generics: opts.generics,
    overloads: opts.overloads,
    skipParameter: opts.skipParameter,
    contextTypes: opts.contextTypes,
  };
}

function pickSchema(
  opts: ResolvedSignatureOptions & ResolvedSchemaOptions,
): ResolvedSchemaOptions {
  return {
    dialect: opts.dialect,
    refStrategy: opts.refStrategy,
    definitionsPath: opts.definitionsPath,
    topRef: opts.topRef,
    additionalProperties: opts.additionalProperties,
    encodeRefs: opts.encodeRefs,
    expose: opts.expose,
    typeMappers: opts.typeMappers,
    identity: opts.identity,
    transport: opts.transport,
    sourceLocations: opts.sourceLocations,
  };
}
