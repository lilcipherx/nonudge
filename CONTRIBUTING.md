# Help reproduce a missed requirement

A small case is especially useful when a check passed but part of the request was still missing, or when a user's earlier edit disappeared.

1. Use a minimal example with fictional files. Leave out real code, private paths, transcripts and credentials.
2. Include the original request, any correction, the starting state, the outcome you expected and what actually changed.
3. For a checker change, add a focused regression test and run `node --test tests/nonudge.test.mjs` with Node 20+ and Git.
4. For an instruction change, compare on the same task with the same agent. Include a counterexample where stopping was correct.

Keep the core instructions short. The checker should report differences without editing project files or guessing which person made a change.
