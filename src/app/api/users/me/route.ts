import { cookies } from "next/headers";
import { adminAuth, adminDb, FieldValue } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth/server";
import { audit } from "@/lib/server/audit";
import { cacheDel } from "@/lib/server/redis";
import { route, ApiError } from "@/lib/server/api";

const RECENT_LOGIN_MAX_SEC = 10 * 60;

export const DELETE = route(
  { auth: "required", rateLimit: { limit: 3, windowSec: 300, name: "user-delete" } },
  async ({ user, req }) => {
    const db = adminDb();
    const uid = user!.uid;
    const authTime = Number((user as unknown as { authTime?: number }).authTime ?? 0);
    if (authTime > 0 && Math.floor(Date.now() / 1000) - authTime > RECENT_LOGIN_MAX_SEC) {
      throw new ApiError(401, "recent_login_required", "Please sign in again before deleting your account.");
    }
    const now = FieldValue.serverTimestamp();

    await Promise.all([
      db.collection(COLLECTIONS.USERS).doc(uid).set(
        {
          isActive: false,
          displayName: "Deleted User",
          email: "",
          bio: "",
          githubUrl: "",
          linkedinUrl: "",
          deletedAt: now,
          updatedAt: now,
        },
        { merge: true }
      ),
      db.collection(COLLECTIONS.USER_PROFILES).doc(uid).set(
        { isPublic: false, displayName: "Deleted User", bio: "", updatedAt: now },
        { merge: true }
      ),
    ]);

    await audit({ actorId: uid, actorEmail: user!.email, action: "user.deleted_self", resource: "users", resourceId: uid, req });
    await cacheDel(`ustate:${uid}`);
    await adminAuth().deleteUser(uid);
    const jar = await cookies();
    const isSecure = process.env.NODE_ENV === "production" || process.env.VERCEL === "1" || req.nextUrl.protocol === "https:";
    jar.set(SESSION_COOKIE, "", sessionCookieOptions(0, isSecure));
    return { ok: true };
  }
);

