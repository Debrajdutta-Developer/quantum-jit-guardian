# Quantum JIT Guardian
## Identity, Just-in-Time Access & Post-Quantum Security Research

Quantum JIT Guardian is a web-based research prototype exploring identity-centric access workflows, just-in-time (JIT) authorization concepts, audit visualization, and post-quantum cryptography themes.

The project combines a React/TypeScript interface with Supabase integration points. It is intended to communicate and experiment with security architecture concepts. A dashboard visualization, synthetic event, or UI control must not be interpreted as evidence that a production identity provider, cryptographic signing service, or distributed enforcement system is operating.

## Research themes

### Identity and JIT access
- Clearance-tier and time-limited access concepts
- Workload identity and SPIFFE-inspired terminology
- Access request and approval workflow visualization
- Identity lifecycle and revocation concepts

### Audit integrity and post-quantum cryptography
- Hash-linked audit-record visualization
- Research integration points for post-quantum signature algorithms
- UI concepts for verification status and audit history

Cryptographic claims depend on the actual implementation, key lifecycle, algorithm configuration, and independent test vectors. The interface alone does not establish cryptographic assurance or tamper-proof storage.

### Observability and simulation
- Operator activity and trust-boundary visualizations
- Security event and threat-feed presentation
- Synthetic telemetry for demonstration and interface testing
- Supabase-backed data paths where configured

Synthetic records are demonstration data and must remain clearly distinguished from real operational telemetry.

## Technology

- React 18
- TypeScript
- Vite
- Tailwind CSS
- Supabase (Auth, Postgres, Realtime, and Edge Functions where configured)
- Web Crypto API and post-quantum library integration points
- TanStack Query

## Local development

Requirements: a supported Node.js runtime and npm.

```bash
git clone https://github.com/Debrajdutta-Developer/quantum-jit-guardian.git
cd quantum-jit-guardian
npm install
```

Create a local `.env` file using the committed template:

```bash
cp .env.example .env
```

Set the Supabase project values in the local file. Use only a publishable/anon client key in browser-exposed variables. Never place a Supabase service-role key, database password, private signing key, or other server secret in a `VITE_*` variable.

Start the development server:

```bash
npm run dev
```

Run available checks:

```bash
npm run lint
npm test
npm run build
```

Review the package scripts before assuming that a check covers backend, cryptographic, or deployment behavior.

## Repository structure

- `src/components/sentinel/` — identity, access, audit, and dashboard interface components
- `src/components/ui/` — reusable UI components
- `src/integrations/supabase/` — Supabase client and generated types
- `src/` — application source
- `public/` — static assets
- `.env.example` — local configuration template

## Security boundaries

- Use only test accounts and Supabase projects you own or are authorized to administer.
- Keep `.env` out of version control; the repository ignores local environment files.
- Do not put service-role credentials or private cryptographic keys in frontend code.
- Treat simulated threat feeds and demo events as synthetic.
- Validate authorization and revocation on trusted server-side components, not only in the browser.
- Do not describe a UI workflow as production enforcement without independently verifying the backend path.

## Project status

**Status: Active research prototype.**

The repository provides a substantial interface and integration-oriented codebase. Production readiness, cryptographic correctness, real-time enforcement, and operational security require separate implementation review, test evidence, and deployment validation.

## Author

**Debraj Dutta — The Ghost**

Identity Security · Zero Trust Concepts · JIT Access · Post-Quantum Cryptography Research
