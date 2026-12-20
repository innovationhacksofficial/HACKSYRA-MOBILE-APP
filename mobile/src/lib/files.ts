import * as Clipboard from "expo-clipboard";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import * as Print from "expo-print";
import { Linking, Share } from "react-native";
import { csvCell, safeExternalHref, safeHttpUrl } from "@shared/lib/security";
import { api } from "@/lib/api";
import { clientAuth, firebaseReady } from "@/lib/firebase";
import { mobileEnv } from "@/lib/env";

const WHATSAPP_HOSTS = new Set(["wa.me", "chat.whatsapp.com", "api.whatsapp.com", "whatsapp.com"]);
const ALLOWED_UPLOAD_MIMES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"]);
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const CLOUD_NAME_RE = /^[a-z0-9_-]+$/i;

function safeFilename(raw: string, fallback = "download.bin"): string {
  const leaf = raw.replace(/\\/g, "/").split("/").pop() || "";
  const cleaned = leaf.replace(/[^a-zA-Z0-9._-]/g, "_").replace(/^\.+/, "").slice(0, 120);
  if (!cleaned || cleaned === "." || cleaned === "..") return fallback;
  return cleaned;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await Clipboard.setStringAsync(text);
    return true;
  } catch {
    return false;
  }
}

export async function shareText(message: string, title?: string): Promise<void> {
  await Share.share({ message, title });
}

export async function openExternalUrl(url: string): Promise<boolean> {
  try {
    const safe = safeExternalHref(url, { allowMailto: true });
    if (!safe) return false;
    const canOpen = await Linking.canOpenURL(safe);
    if (canOpen) {
      await Linking.openURL(safe);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function openWhatsAppShare(text: string, groupUrl?: string | null): Promise<void> {
  await copyToClipboard(text);
  let target = `https://wa.me/?text=${encodeURIComponent(text)}`;
  if (groupUrl) {
    const safe = safeHttpUrl(groupUrl);
    if (safe) {
      try {
        const parsed = new URL(safe);
        if (parsed.protocol === "https:" && WHATSAPP_HOSTS.has(parsed.hostname.toLowerCase())) {
          target = safe;
        }
      } catch {
        // Fallback to wa.me share link
      }
    }
  }
  await openExternalUrl(target);
}

export async function exportTextFile(
  filename: string,
  content: string,
  mimeType = "text/plain"
): Promise<boolean> {
  try {
    const baseDir = FileSystem.cacheDirectory ?? FileSystem.documentDirectory;
    if (!baseDir) return false;
    const fileUri = `${baseDir}${safeFilename(filename, "export.txt")}`;
    if (!fileUri.startsWith(baseDir)) return false;
    await FileSystem.writeAsStringAsync(fileUri, content, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri, { mimeType, dialogTitle: safeFilename(filename) });
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function exportCsvFile(
  filename: string,
  headers: string[],
  rows: unknown[][]
): Promise<boolean> {
  const lines = [
    headers.map(csvCell).join(","),
    ...rows.map((row) => row.map(csvCell).join(",")),
  ];
  return exportTextFile(safeFilename(filename, "export.csv"), lines.join("\r\n"), "text/csv");
}

export async function downloadAndSharePdf(apiPath: string, filename: string): Promise<boolean> {
  try {
    const baseDir = FileSystem.cacheDirectory ?? FileSystem.documentDirectory;
    if (!baseDir) return false;

    const base = new URL(mobileEnv.apiUrl);
    const rawUrl = /^https?:\/\//i.test(apiPath)
      ? apiPath
      : `${mobileEnv.apiUrl}${apiPath.startsWith("/") ? apiPath : `/${apiPath}`}`;
    const parsedUrl = new URL(rawUrl);

    // Strictly refuse non-HTTPS in production and only send Bearer token to our own API origin!
    const isSameApiOrigin = parsedUrl.origin === base.origin;
    if (parsedUrl.protocol !== "https:" && !(__DEV__ && isSameApiOrigin)) {
      return false;
    }

    const headers: Record<string, string> = {};
    if (isSameApiOrigin && firebaseReady()) {
      const user = clientAuth().currentUser;
      if (user) headers.Authorization = `Bearer ${await user.getIdToken()}`;
    }

    const cleanName = safeFilename(filename, "document.pdf");
    const fileUri = `${baseDir}${cleanName}`;
    if (!fileUri.startsWith(baseDir)) return false;

    const res = await FileSystem.downloadAsync(parsedUrl.toString(), fileUri, { headers });
    if (res.status >= 200 && res.status < 300 && (await Sharing.isAvailableAsync())) {
      await Sharing.shareAsync(res.uri, { mimeType: "application/pdf", dialogTitle: cleanName });
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function printHtmlReceipt(html: string): Promise<void> {
  await Print.printAsync({ html });
}

export interface MobilePickedFile {
  uri: string;
  name: string;
  type: string;
  size?: number;
}

/**
 * Hardened mobile upload matching src/app/api/uploads/cloudinary-sign/route.ts:
 * - Validates MIME allowlist & <= 8MB size before upload
 * - Validates sign.cloudName before interpolating URL
 * - Uses exact backend contract: `{ path }` -> `{ assetFolder, publicId, allowedFormats }`
 */
export async function uploadMobileFile(
  file: MobilePickedFile,
  pathPrefix: string
): Promise<{ url: string }> {
  const mime = (file.type || "").toLowerCase();
  if (!ALLOWED_UPLOAD_MIMES.has(mime)) {
    throw new Error("Please select a PNG, JPG, WebP, or GIF image.");
  }
  if (file.size && file.size > MAX_UPLOAD_BYTES) {
    throw new Error("Image must be 8 MB or smaller.");
  }

  const safeName = safeFilename(file.name, "upload.jpg");
  const normalizedPath = `${pathPrefix.replace(/\/+$/, "")}/${safeName}`;

  try {
    const sign = await api<{
      cloudName: string;
      apiKey: string;
      timestamp: number;
      signature: string;
      assetFolder: string;
      publicId: string;
      allowedFormats?: string;
    }>("/api/uploads/cloudinary-sign", {
      method: "POST",
      body: { path: normalizedPath },
    });

    if (CLOUD_NAME_RE.test(sign.cloudName)) {
      const form = new FormData();
      form.append("file", {
        uri: file.uri,
        name: safeName,
        type: mime,
      } as unknown as Blob);
      form.append("api_key", sign.apiKey);
      form.append("timestamp", String(sign.timestamp));
      form.append("signature", sign.signature);
      form.append("asset_folder", sign.assetFolder);
      form.append("public_id", sign.publicId);
      if (sign.allowedFormats) form.append("allowed_formats", sign.allowedFormats);

      const cloudRes = await fetch(
        `https://api.cloudinary.com/v1_1/${sign.cloudName}/image/upload`,
        { method: "POST", body: form }
      );
      if (cloudRes.ok) {
        const json = (await cloudRes.json()) as { secure_url?: string };
        if (json.secure_url && json.secure_url.startsWith("https://")) {
          return { url: json.secure_url };
        }
      }
    }
  } catch {
    // Fall through to local dev upload fallback
  }

  // Fallback: backend /api/uploads/local (disabled in production)
  const fallbackForm = new FormData();
  fallbackForm.append("file", {
    uri: file.uri,
    name: safeName,
    type: mime,
  } as unknown as Blob);
  fallbackForm.append("path", normalizedPath);

  const res = await api<{ url: string }>("/api/uploads/local", {
    method: "POST",
    body: fallbackForm,
  });
  return { url: res.url };
}
