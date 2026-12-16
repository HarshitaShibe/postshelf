import type { NextRequest } from "next/server";
import { intakeLink } from "@/server/link-intake";
import { sourceOfUrl } from "@/lib/source";
import { apiClient, bearerToken, fromDbError, json, tokenRateGate, unauthorized, workspaceParam } from "@/server/api-v1";

/**
 * GET /api/v1/posts/lookup?url=…&workspace=… — validate a link (resolving short links on the
 * server), and report where it leads and whether it's already saved.
 */
export async function GET(request: NextRequest) {
  const token = bearerToken(request);
  if (!token) return unauthorized();
  const workspace = workspaceParam(request.nextUrl.searchParams.get("workspace"));
  if (workspace === undefined) return json({ error: "validation", message: "Unknown library." }, 400);
  const intake = await intakeLink(request.nextUrl.searchParams.get("url") ?? "", {
    allowResolve: tokenRateGate(token, "api.resolve", 30, 60),
  });
  if (!intake.ok) return json({ valid: false, message: intake.error });
  const link = intake.value;
  const { data, error } = await apiClient().rpc("api_find_post", { p_token: token, p_canonical_key: link.canonicalKey, p_workspace_id: workspace ?? undefined });
  if (error) return fromDbError(error, "lookup");
  return json({
    valid: true,
    url: link.url,
    originalUrl: link.originalUrl,
    resolution: link.resolution,
    kind: link.kind,
    host: link.host,
    isLinkedIn: link.isLinkedIn,
    source: sourceOfUrl(link.url),
    removedParams: link.removedParams,
    suggestedTitle: link.suggestedTitle,
    author: link.author,
    duplicate: data ?? null,
  });
}
