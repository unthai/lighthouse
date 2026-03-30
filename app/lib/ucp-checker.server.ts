import { validateShopDomain } from "./url-allowlist.server";

export interface UcpInfrastructureCheck {
  ucpManifestFound: boolean;
  ucpManifestValid: boolean;
  llmsTxtFound: boolean;
  ucpVersion: string | null;
  infrastructureScore: number;
}

export async function checkUcpInfrastructure(
  shopDomain: string
): Promise<UcpInfrastructureCheck> {
  try {
    validateShopDomain(shopDomain);
  } catch {
    return {
      ucpManifestFound: false,
      ucpManifestValid: false,
      llmsTxtFound: false,
      ucpVersion: null,
      infrastructureScore: 0,
    };
  }

  const baseUrl = `https://${shopDomain}`;
  let ucpManifestFound = false;
  let ucpManifestValid = false;
  let llmsTxtFound = false;
  let ucpVersion: string | null = null;

  // Run both checks in parallel to halve worst-case latency (10s → 5s)
  const [ucpResult, llmsResult] = await Promise.allSettled([
    fetch(`${baseUrl}/.well-known/ucp`, {
      signal: AbortSignal.timeout(5000),
      headers: { Accept: "application/json" },
    }),
    fetch(`${baseUrl}/llms.txt`, {
      signal: AbortSignal.timeout(5000),
    }),
  ]);

  if (ucpResult.status === "fulfilled" && ucpResult.value.ok) {
    ucpManifestFound = true;
    try {
      const manifest = (await ucpResult.value.json()) as Record<string, unknown>;
      const ucp = manifest.ucp as Record<string, unknown> | undefined;
      if (ucp?.version) {
        ucpManifestValid = true;
        ucpVersion = ucp.version as string;
      }
    } catch {
      // JSON parse failed but endpoint responded
    }
  }

  if (llmsResult.status === "fulfilled") {
    llmsTxtFound = llmsResult.value.ok;
  }

  let infrastructureScore = 0;
  if (ucpManifestFound) infrastructureScore += 2;
  if (ucpManifestValid) infrastructureScore += 1;
  if (llmsTxtFound) infrastructureScore += 2;

  return { ucpManifestFound, ucpManifestValid, llmsTxtFound, ucpVersion, infrastructureScore };
}
