// Browser-side wrappers: network failures become { ok: false } instead of crashing the page (see safe-action.ts).
import * as server from "@/server/actions/pages";
import { safeAction } from "@/lib/safe-action";

export const createPage = safeAction(server.createPage);
export const savePage = safeAction(server.savePage);
export const deletePage = safeAction(server.deletePage);
export const duplicatePage = safeAction(server.duplicatePage);
export const loadPageShareLink = safeAction(server.loadPageShareLink);
export const setPageShareLink = safeAction(server.setPageShareLink);
export const findItemsForPage = safeAction(server.findItemsForPage);
