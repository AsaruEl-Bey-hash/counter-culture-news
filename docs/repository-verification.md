# Repository verification

The `Repository verification` GitHub Actions workflow runs on pushes and pull requests to `main`, nightly, and when started manually from the Actions tab.

It checks the Counter Culture News checkout with the project's lint, TypeScript, production build, and dependency advisory commands. It also checks that the referenced R3ALITY CHECK, REBEL RELAY, and World Monitor GitHub repositories remain reachable and active, then records each default branch, latest push time, license label, and latest commit in the Actions run summary. Dependency advisories remain a blocking check; it runs last so the other verification results are still produced when an advisory is present.

The referenced-project step uses read-only GitHub API metadata. It does not clone or execute code from those repositories. The workflow does not make fact classifications or publish reporting; editors continue to own those decisions.
