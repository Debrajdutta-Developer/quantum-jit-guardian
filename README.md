# Quantum JIT Guardian 🛡️⚛️

Quantum JIT Guardian is a futuristic, high-performance security operations center (SOC) dashboard and identity management system. It demonstrates a state-of-the-art Zero Trust architecture, leveraging **Just-In-Time (JIT) access**, **SPIFFE-style identities**, and **Post-Quantum Cryptography (PQC)** to secure workloads against both current and future threats.

## 🚀 How It Works (Enterprise Grade)

The system is built on a "Sentinel" architecture that orchestrates identity and access across a distributed environment. It is **production-hardened**, featuring a decoupled data orchestrator that seamlessly integrates live Supabase data with high-fidelity synthetic telemetry.

### 1. Identity & JIT Access (The Heart)
Instead of static credentials, the system uses **Short-lived Verifiable Identity Documents (SVIDs)** following the SPIFFE standard. 
- **Enterprise Governance:** Configure TTLs and issuance policies in `src/config/enterprise.ts`.
- **JIT Flow:** When an operator or service needs access, they request a clearance tier.
- **Production Edge Functions:** Standardized error handling, rigorous JWT validation, and automated audit logging.

### 2. Post-Quantum Audit Ledger (The Memory)
All critical security events—token issuance, access denials, and policy changes—are recorded in a **PQC Ledger**.
- Each entry is cryptographically linked to the previous one (forming a hash chain).
- Entries are signed using the **ML-DSA-65** (Dilithium) algorithm, ensuring the audit log remains immutable and verifiable even in a post-quantum world.

### 3. Data & Observability (Hybrid Engine)
- **Live Integration:** `SentinelState.tsx` merges live records from Supabase (via `useLiveLedger`) with synthetic events to provide a rich, always-alive HUD.
- **Configuration Layer:** Centralized enterprise settings in `src/config/enterprise.ts` allow for easy tuning of security thresholds, behavior baselines, and system TTLs.
- **Mission Control HUD:** Real-time stream of authentication attempts, trust boundary mapping, and operator behavior drift detection.

---

## 🛠️ What It Works (Features)

- **Identity Orchestration:** Automated issuance of SPIFFE-compatible SVIDs.
- **Multi-Tier Clearance:** Granular access levels (Alpha, Sigma, Omega) with varying permissions and TTLs.
- **Quantum-Resistant Auditing:** Long-term integrity for security logs using ML-DSA.
- **Threat Intelligence Feed:** Interactive dashboard showing simulated global threats and local system health.
- **Geo-Fencing:** Location-based security testing and enforcement.
- **Behavioral Drift Detection:** Identifying "anomalous" operator behavior relative to established baselines.
- **Global Kill Switch:** Immediate revocation of all active identities across the distributed environment.

---

## 🏢 Enterprise Implementation Guide

How a software company can implement this architecture in their own stack:

### Step 1: Transition to Workload Identity (SPIRE)
Stop using static API keys. Implement **SPIRE** (the SPIFFE Runtime Environment) to automatically issue short-lived certificates to your microservices. Use these identities for mTLS and internal API authentication.

### Step 2: Implement JIT Governance
Move from "Always-On" permissions to **Just-In-Time access**. 
- Users/Services should have zero standing permissions. 
- Use an orchestration layer (like the one in this project) to grant temporary roles based on verified requests and multi-factor authentication.

### Step 3: PQC Audit Readiness
Audit logs are often required to be kept for years. To protect them against "Harvest Now, Decrypt Later" attacks, start dual-signing your logs.
- Sign with a standard algorithm (RSA/ECDSA) for current compliance.
- Sign with a Post-Quantum algorithm (like Dilithium) to ensure the log's integrity for the next 10-20 years.

### Step 4: Centralized Kill Switch
Implement a global revocation bus. When a breach is detected, your system should be able to broadcast a "REVOKE" signal that all services (API Gateways, Load Balancers, Databases) can ingest to immediately block a specific identity or tier.

---

## 💻 Tech Stack

- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS.
- **UI Components:** Radix UI, Shadcn UI, Lucide Icons, Recharts.
- **Backend/Infrastructure:** Supabase (Auth, Postgres, Realtime, Edge Functions).
- **Cryptography:** `@noble/post-quantum` (ML-DSA), Web Crypto API (RSA).
- **State Management:** TanStack Query (React Query) + Custom Context Providers.

## 🏁 Getting Started

1. **Clone the repo.**
2. **Install dependencies:** `npm install`
3. **Setup Supabase:** 
   - Create a new project on [Supabase](https://supabase.com/).
   - Run the migrations found in `supabase/migrations`.
   - Set up the Edge Functions in `supabase/functions`.
4. **Environment Variables:** Create a `.env` file with your `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
5. **Run local dev:** `npm run dev`

---
*Created by Debraj Dutta*
