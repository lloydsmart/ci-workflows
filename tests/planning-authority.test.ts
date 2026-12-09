import assert from "node:assert/strict";
import { test } from "node:test";
import type { Discovery } from "../src/core/discovery/model.ts";
import type { Dependency, Source, Target } from "../src/core/modules/model.ts";
import {
  type InvocationEvidence,
  prepareInvocations as prepare,
  type ReviewedInvocation,
} from "../src/core/planning/authority.ts";
import { resolvePolicy } from "../src/core/policy/resolve.ts";
import { type Grant, parseConfiguration } from "../src/core/policy/schema.ts";
import {
  type PolicyRun,
  verifyPolicyInputs,
} from "../src/core/policy/trust.ts";
import { objectId } from "../src/core/revision.ts";

const platform = "1".repeat(40);
const repository = "sample/consumer";
function revision(id: string) {
  const hash = objectId(id.repeat(40));
  if (!hash) throw new Error("Invalid fixture revision");
  return { repository, commit: hash, tree: hash };
}
const trusted = revision("2");
const hosted: PolicyRun = {
  repository,
  invocation: "run-1/2",
  event: "push",
  candidate: { kind: "committed", revision: revision("3") },
};
const local: PolicyRun = {
  repository,
  invocation: "session",
  event: "staged",
  candidate: { kind: "staged", digest: "4".repeat(64) },
};
function resolve(
  grants: readonly Grant[] = [],
  run = hosted,
  optIn?: readonly Grant[],
) {
  const inputs = verifyPolicyInputs(
    run,
    {
      source: run.event === "staged" ? "operator-pin" : "host-authority",
      authority: "owner",
      revision: trusted,
      run,
    },
    {
      trusted: {
        status: "loaded",
        identity: { kind: "committed", revision: trusted },
        configuration: parseConfiguration({ version: 1, grants }),
      },
      candidate: { status: "absent", identity: run.candidate },
    },
  );
  return resolvePolicy(inputs, optIn ? { run, projectCode: optIn } : undefined);
}
const capability = "python.format";
const project = "app";
const scope = { kind: "project", path: project } as const;
const paths = ["app/a.py", "app/b.py"];
function source(path: string): Source {
  return {
    path,
    findings: [],
    ownership: {
      kind: "associated",
      associations: [
        {
          project: { root: project, ecosystem: "python" },
          basis: "source-layout",
          manifest: "app/pyproject.toml",
        },
      ],
    },
  };
}
const target: Target = {
  id: JSON.stringify([capability, scope.kind, scope.path]),
  module: capability,
  scope,
  sources: paths.map(source),
  unconditional: false,
};
function discovery(run: PolicyRun): Discovery {
  return {
    identity: run.candidate,
    projects: [],
    workspaces: [],
    inspectedBytes: 0,
    files: paths.map((path) => ({
      path,
      type: "file",
      findings: [],
      issues: [],
      ownership: source(path).ownership,
    })),
  };
}
function prepareInvocations(
  policy: ReturnType<typeof resolve>,
  platform: string,
  supplied?: InvocationEvidence,
) {
  const prepared = prepare(policy, platform, supplied);
  return {
    ...prepared,
    assess: prepared.bindContext(discovery(policy.run), []),
  };
}
const contract: ReviewedInvocation = {
  id: "fixture-format",
  capability,
  scope,
  sources: paths,
  contextInputs: [],
  selection: "exact-sources",
  toolDigest: "a".repeat(64),
  runtimeDigest: "b".repeat(64),
  operations: [],
};
const established: InvocationEvidence["conditions"][number]["established"] = [
  "verified-tool",
  "verified-runtime",
  "read-only-inputs",
  "scope-and-context",
  "network-boundary",
  "credential-boundary",
  "native-configuration",
  "findings-threshold",
  "data-only",
  "isolated-project-code",
  "read-only-services",
  "line-length",
];
function evidence(
  contracts: readonly ReviewedInvocation[] = [contract],
  run = hosted,
): InvocationEvidence {
  return {
    run,
    platform,
    registryVersion: 1,
    contracts,
    conditions: contracts.map(({ id }) => ({ contract: id, established })),
  };
}
const code: Grant = {
  capability,
  project,
  operation: "project-code",
  target: "format-plugin",
};
const network: Grant = {
  capability,
  project,
  operation: "network",
  target: "format-cache",
};
const credential: Grant = {
  capability,
  project,
  operation: "credential",
  target: "cache-read",
};
const privileged: ReviewedInvocation = {
  ...contract,
  operations: [code, network, credential],
};
const settings = { lineLength: 88 };

test("declarations give no execution readiness; independently reviewed exact data-only scope can be ready", () => {
  const policy = resolve([code, network, credential]);
  const ordinary = prepareInvocations(policy, platform);
  assert.deepEqual(ordinary.contracts, []);
  assert.equal(ordinary.authorityKey(target, source(paths[0] as string)), null);
  const absent = ordinary.assess(target, paths, null, settings);
  assert.equal(absent.authority, "unassessed");
  assert.equal(absent.readiness, "unavailable");
  assert.deepEqual(absent.reasons, ["no-reviewed-invocation"]);

  const fixture = prepareInvocations(resolve(), platform, evidence());
  assert.equal(fixture.authorityKey(target, source("app/a.py")), contract.id);
  const ready = fixture.assess(target, ["app/a.py"], contract.id, settings);
  assert.equal(ready.authority, "authorised");
  assert.equal(ready.readiness, "ready");
  assert.deepEqual(ready.grants, []);
  assert.deepEqual(ready.reasons, []);
  const gap = fixture.assess(target, paths, contract.id, settings, true);
  assert.equal(gap.readiness, "unavailable");
  assert.deepEqual(gap.reasons, ["unresolved-coverage"]);
});

test("project code, network and credential needs are separate exact grants in the original project", () => {
  const instance = evidence([privileged]);
  const complete = prepareInvocations(
    resolve([code, network, credential]),
    platform,
    instance,
  );
  const ready = complete.assess(target, paths, contract.id, settings);
  assert.equal(ready.readiness, "ready");
  assert.equal(ready.grants.length, 3);
  for (const alternate of [
    { ...network, operation: "credential" as const },
    { ...network, capability: "python.lint" },
    { ...network, project: "app/child" },
    { ...network, target: "other-cache" },
  ]) {
    const fixture = prepareInvocations(
      resolve([code, credential, alternate]),
      platform,
      instance,
    );
    const denied = fixture.assess(target, paths, contract.id, settings);
    assert.equal(denied.readiness, "not-authorised");
    assert.deepEqual(denied.reasons, ["missing-standing-grant"]);
    assert.deepEqual(denied.grants.find((g) => !g.standing)?.request, network);
  }
  for (const ownership of [
    { kind: "standalone" },
    { kind: "unresolved", boundaries: [] },
    {
      kind: "associated",
      associations: [
        {
          project: { root: "app/other", ecosystem: "python" },
          basis: "source-layout",
          manifest: "app/other/pyproject.toml",
        },
      ],
    },
  ] satisfies Source["ownership"][]) {
    const uncertain = {
      ...target,
      sources: paths.map((path) => ({ ...source(path), ownership })),
    };
    const key = complete.authorityKey(
      uncertain,
      uncertain.sources[0] as Source,
    );
    assert.notEqual(key, contract.id);
    const denied = complete.assess(uncertain, paths, key, settings);
    assert.equal(denied.authority, "not-authorised");
    assert.deepEqual(denied.reasons, ["project-boundary"]);
  }
});

test("only opted-in local project code can proceed; local opt-in does not grant other resources", () => {
  const instance = evidence([privileged], local);
  function check(grants: readonly Grant[], optIn?: readonly Grant[]) {
    return prepareInvocations(
      resolve(grants, local, optIn),
      platform,
      instance,
    ).assess(target, paths, contract.id, settings);
  }
  assert.deepEqual(check(privileged.operations).reasons, [
    "missing-operator-opt-in",
  ]);
  assert.equal(check(privileged.operations, [code]).readiness, "ready");
  assert.equal(check([code], [code]).readiness, "not-authorised");
  assert.equal(
    check(privileged.operations, [{ ...code, target: "other" }]).readiness,
    "not-authorised",
  );
});

test("runtime, native policy and isolation controls must hold for the actual run", () => {
  for (const missing of established.filter(
    (c) => c !== "isolated-project-code" && c !== "read-only-services",
  )) {
    const instance = {
      ...evidence(),
      conditions: [
        {
          contract: contract.id,
          established: established.filter((c) => c !== missing),
        },
      ],
    };
    const fixture = prepareInvocations(resolve(), platform, instance);
    const assessment = fixture.assess(target, paths, contract.id, settings);
    assert.equal(assessment.authority, "authorised");
    assert.equal(assessment.readiness, "unavailable");
    assert.deepEqual(assessment.reasons, [missing]);
  }
  const noHost = prepareInvocations(resolve(), platform, {
    ...evidence(),
    conditions: [],
  });
  assert.equal(
    noHost.assess(target, paths, contract.id, settings).readiness,
    "unavailable",
  );
  const service = prepareInvocations(resolve(privileged.operations), platform, {
    ...evidence([privileged]),
    conditions: [
      {
        contract: contract.id,
        established: established.filter((c) => c !== "read-only-services"),
      },
    ],
  });
  const allowed = service.assess(target, paths, contract.id, settings);
  assert.equal(allowed.authority, "authorised");
  assert.equal(allowed.readiness, "unavailable");
  assert.deepEqual(allowed.reasons, ["read-only-services"]);
  const projectWorker = prepareInvocations(
    resolve(privileged.operations),
    platform,
    {
      ...evidence([privileged]),
      conditions: [
        {
          contract: contract.id,
          established: established.filter((c) => c !== "isolated-project-code"),
        },
      ],
    },
  );
  assert.deepEqual(
    projectWorker.assess(target, paths, contract.id, settings).reasons,
    ["isolated-project-code"],
  );
});

test("different exact source bindings stay separate; a whole-target review cannot cover a partition", () => {
  const whole: ReviewedInvocation = { ...contract, selection: "whole-target" };
  const intact = prepareInvocations(resolve(), platform, evidence([whole]));
  assert.equal(
    intact.assess(target, paths, whole.id, settings).readiness,
    "ready",
  );
  assert.deepEqual(
    intact.assess(target, ["app/b.py"], whole.id, settings).reasons,
    ["partition-unsupported"],
  );

  const first = { ...contract, sources: ["app/a.py"] };
  const second = {
    ...privileged,
    id: "fixture-project-code",
    sources: ["app/b.py"],
  };
  const fixture = prepareInvocations(
    resolve(),
    platform,
    evidence([second, first]),
  );
  for (const [binding, readiness] of [
    [first, "ready"],
    [second, "not-authorised"],
  ] as const) {
    const key = fixture.authorityKey(
      target,
      source(binding.sources[0] as string),
    );
    assert.equal(key, binding.id);
    assert.equal(
      fixture.assess(target, binding.sources, key, settings).readiness,
      readiness,
    );
  }
  assert.throws(() => fixture.assess(target, paths, first.id, settings));
  assert.throws(() => fixture.assess(target, ["app/other.py"], null, settings));
  assert.throws(() =>
    fixture.assess(target, ["app/a.py", "app/a.py"], first.id, settings),
  );
  assert.deepEqual(
    fixture.evidence,
    prepareInvocations(resolve(), platform, evidence([first, second])).evidence,
  );
});

test("native context permits exactly the applicable regular ancillary inputs, including evidenced shared inputs outside the project", () => {
  const policy = resolve();
  const captured = discovery(hosted);
  const native = {
    module: capability,
    path: "app/ruff.toml",
    root: "app",
    kind: "native-config",
  } as const;
  const shared = {
    module: null,
    path: "Cargo.lock",
    root: "app",
    kind: "workspace-lock",
  } as const;
  const unrelated = { ...native, path: "other/ruff.toml", root: "other" };
  for (const path of [native.path, shared.path, unrelated.path]) {
    captured.files.push({
      path,
      type: "file",
      findings: [],
      issues: [],
      ownership: { kind: "standalone" },
    });
  }
  const dependencies: Dependency[] = [
    native,
    shared,
    unrelated,
    {
      ...native,
      root: "",
      kind: "orchestration",
      path: ".github/workflows/ci.yml",
    },
  ];
  function check(contextInputs: string[]) {
    const prepared = prepare(
      policy,
      platform,
      evidence([{ ...contract, contextInputs }]),
    );
    return prepared.bindContext(captured, dependencies)(
      target,
      paths,
      contract.id,
      settings,
    );
  }
  assert.equal(check([native.path, shared.path]).readiness, "ready");
  for (const paths of [
    [],
    [native.path],
    [native.path, shared.path, unrelated.path],
  ]) {
    assert.deepEqual(check(paths).reasons, ["context-inputs"]);
  }
  const lock = captured.files.find((f) => f.path === shared.path);
  assert.ok(lock);
  lock.type = "symlink";
  assert.deepEqual(check([native.path, shared.path]).reasons, [
    "context-inputs",
  ]);
  assert.throws(() =>
    prepare(policy, platform, evidence()).bindContext(
      discovery(local),
      dependencies,
    ),
  );
});

test("strict reviewed input rejects mismatches, duplicate bindings, unsupported operations and cross-run readiness", () => {
  const instance = evidence();
  const policy = resolve();
  assert.throws(
    () => prepare({ ...policy }, platform, instance),
    /Unchecked effective policy/,
  );
  for (const changed of [
    { ...instance, run: { ...hosted, invocation: "another" } },
    { ...instance, run: local },
    { ...instance, run: { ...hosted, repository: "elsewhere" } },
    { ...instance, platform: "0".repeat(40) },
    { ...instance, registryVersion: 2 },
    { ...instance, contracts: [contract, { ...contract, id: "overlap" }] },
    {
      ...instance,
      contracts: [
        { ...contract, operations: [{ ...network, operation: "publish" }] },
      ],
    },
    {
      ...instance,
      contracts: [
        { ...contract, operations: [{ ...network, capability: "yaml.lint" }] },
      ],
    },
    {
      ...instance,
      contracts: [
        {
          ...contract,
          capability: "compose.validate",
          operations: [{ ...credential, capability: "compose.validate" }],
        },
      ],
    },
    { ...instance, contracts: [{ ...contract, capability: "secrets.scan" }] },
    {
      ...instance,
      contracts: [{ ...contract, sources: ["application/a.py"] }],
    },
    { ...instance, contracts: [{ ...contract, sources: ["app/../api.py"] }] },
    { ...instance, contracts: [{ ...contract, toolDigest: "latest" }] },
    { ...instance, contracts: [{ ...contract, command: "untrusted" }] },
    { ...instance, conditions: [{ contract: "unknown", established }] },
    {
      ...instance,
      conditions: [{ contract: contract.id, established: ["everything"] }],
    },
    { ...instance, contracts: Array(65).fill(contract) },
  ])
    assert.throws(() =>
      prepareInvocations(policy, platform, changed as InvocationEvidence),
    );
});
