try {
  const { run } = await import("./main.ts");
  process.exitCode = await run(process.env, fetch);
} catch {
  console.log("b2-action-unavailable");
  process.exitCode = 1;
}
