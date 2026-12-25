"use server";

import { api } from "@convex/_generated/api";
import { fetchAuthMutation } from "@/lib/convex";
import { assertAdmin } from "@/lib/session";
import { invalidate, TAGS } from "@/server/cache";
import { ok, toActionError, type ActionResult } from "./result";

/** Saves a guide from Admin → Guides. Convex cleans it against its default (convex/lib/guide.ts sanitizeGuide). */
export async function saveGuide(key: string, data: unknown): Promise<ActionResult> {
  try {
    await assertAdmin();
    if (!/^[a-z0-9-]{1,40}$/.test(key)) throw new Error("bad key");
    await fetchAuthMutation(api.guides.save, { key, data });
    invalidate(TAGS.guides);
    return ok(undefined);
  } catch (err) {
    return toActionError(err, "saveGuide");
  }
}

export async function resetGuide(key: string): Promise<ActionResult> {
  try {
    await assertAdmin();
    await fetchAuthMutation(api.guides.reset, { key });
    invalidate(TAGS.guides);
    return ok(undefined);
  } catch (err) {
    return toActionError(err, "resetGuide");
  }
}
