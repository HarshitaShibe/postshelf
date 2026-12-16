import type { NextRequest } from "next/server";
import { apiClient, bearerToken, fromDbError, json, unauthorized, workspaceParam } from "@/server/api-v1";

/**
 * GET /api/v1/me?workspace=<id> — who the token belongs to, the libraries it can save to
 * (personal first, then workspaces where the user is an editor or above), and the chosen
 * library's collections and tags for the extension's pickers. No workspace: personal.
 */
export async function GET(request: NextRequest) {
  const token = bearerToken(request);
  if (!token) return unauthorized();
  const workspace = workspaceParam(request.nextUrl.searchParams.get("workspace"));
  if (workspace === undefined) return json({ error: "validation", message: "Unknown library." }, 400);
  const { data, error } = await apiClient().rpc("api_library", { p_token: token, p_workspace_id: workspace ?? undefined });
  if (error) return fromDbError(error, "me");
  return json(data);
}
