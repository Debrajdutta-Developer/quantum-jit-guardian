/**
 * SENTINEL ENTERPRISE CONFIGURATION
 * Centralized governance for JIT access, PQC policies, and SOC behavior.
 */

export const ENTERPRISE_CONFIG = {
  // Identity Governance
  SVID: {
    ISSUER_URI: "spiffe://sentinel.vault",
    ALGORITHMS: {
      IDENTITY: "RS256",
      AUDIT: "ML-DSA-65",
    },
    TTL: {
      ALPHA: 900,  // 15m
      SIGMA: 1800, // 30m
      OMEGA: 3600, // 1h
    },
    AUTO_REVOCATION: true,
  },

  // SOC Behavior Scoring
  THREAT_INTELLIGENCE: {
    BASELINE_STABILITY: 0.85,
    DRIFT_THRESHOLD: 0.15,
    AUTO_MITIGATION: false, // Set to true to enable automated kill-switch
  },

  // Integrations
  CLOUD_IAM: {
    AWS_WEBHOOK_URL: "https://api.aws.internal/iam/emergency-revoke",
    GCP_WEBHOOK_URL: "https://api.gcp.internal/iam/flush",
    K8S_MESH_URL: "https://istio.internal/mesh/isolate",
  },

  // Observability
  HUD: {
    REFRESH_RATE_MS: 1500,
    MAX_LOG_ENTRIES: 80,
    GEO_FENCE_ENABLED: true,
  },

  // Compliance & Audit
  AUDIT: {
    HASH_CHAIN_ENABLED: true,
    PQC_ENFORCED: true,
    RETENTION_PERIOD_DAYS: 365,
  },
} as const;

export type EnterpriseConfig = typeof ENTERPRISE_CONFIG;
