// Freeze a bounded graph owned by the core. Shared nodes are visited once.
// Callers may reuse subgraphs already known to be recursively immutable.
export function freezeEvidence(value: unknown): void {
  if (value === null || typeof value !== "object" || Object.isFrozen(value))
    return;
  for (const field of Object.values(value)) freezeEvidence(field);
  Object.freeze(value);
}
