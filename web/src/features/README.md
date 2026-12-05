# Feature modules

Create one domain folder per feature as that feature begins. Keep its UI, validation schemas, and domain logic together where practical. Put server-only persistence modules in that feature's `server/` directory. Keep domain rules typed and independently testable; place only genuinely shared UI in `src/components/` and shared infrastructure in `src/lib/`.

Follow the one-feature acceptance, test, documentation, and finalization gate in the workspace `AGENTS.md`.
