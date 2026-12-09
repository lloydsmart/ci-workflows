export function foundationInfo(
  operation: string | undefined,
): string | undefined {
  if (operation === "about") {
    return "CI Workflows development foundation. No validation was run.";
  }
  return undefined;
}
