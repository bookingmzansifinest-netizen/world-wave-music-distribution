# FM PROJECT

Independent mobile-first organisation finance application.

## Current status
- Initial responsive app shell and installable web-app manifest.
- No live authentication, database, invitations, financial transactions, approvals, or storage are connected yet.
- Financial figures are deliberately blank; the interface does not invent balances.

## Planned secure backend
A separate Supabase project is required for FM PROJECT. It must not reuse the MZANZI music database.

Planned modules:
- Admin-managed organisation, directors and signatories.
- Single-use invitation links and forced password/PIN change on first login.
- Configurable dual-signatory approval rules.
- Payment requests and supporting documents.
- Admin payment recording with proof of payment and bank reference.
- Funds received, balance reconciliation, reports and immutable audit events.

Actual bank transfers remain outside the app. Recorded balances must reconcile to bank statements.
