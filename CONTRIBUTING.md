# Contributing to SideCue

Start with a concrete call scenario. Who needs to signal whom? What should each participant see? Describe the behavior in an issue before a large change.

1. Follow the local setup in [README](README.md#local-development).
2. Create a focused branch from main. Keep production secrets out of development.
3. Edit the source in src/ for effects. The generated effects bundle is ignored.
4. Add a regression test in test/ for any change to joining, delivery or cleanup. Include a third participant who should receive nothing.
5. Run the build and tests. For relay work, also run against a disposable local Redis instance. Never run tests against production.
6. Open a pull request with the scenario, screenshots where relevant, and test results. Use fictional data and cover all invitation fields.

Keep the host in control of room lifetime. Keep session content out of analytics, persistent storage and logs. Preserve focus, contrast, reduced motion and the no-effects option. Include third-party notices when adding dependencies.
