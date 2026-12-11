# Releases

## v1.1.0 · December 11, 2026

Option F becomes the live interface with Needs review, consistent funding warnings, and separate available and projected COP coverage. The cash-left explanation remains a fictional sample prototype at `v2-f/?demo=shortfall`.

The release reuses the production local-storage key, Supabase configuration, sync session and conflict protection. Existing version-2 JSON backups remain compatible. Private financial data stays outside the repository. Sample mode disables persistence and sync.

The existing `v2-d/` link forwards to `v2-f/`, preserving query parameters and timeline links. The previous interface remains at `v2-d/rollback.html`. It uses the same ledger and should be used in one tab at a time.

Validation includes ledger calculations, storage and backup compatibility, sign-in availability, sample isolation, and desktop/mobile layout checks.
