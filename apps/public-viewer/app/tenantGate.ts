import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

export async function ensureTenantCookie(path: string) {
  let incoming: Awaited<ReturnType<typeof headers>>;
  try {
    incoming = await headers();
  } catch {
    // リクエストの外（ビルド時・テスト）では ALB のヘッダが無いので、確かめることが無い
    return;
  }
  if (!incoming.get("x-amzn-oidc-identity")) return;
  const jar = await cookies();
  if (jar.get("dd_tenant")) return;
  const host = incoming.get("x-forwarded-host") || incoming.get("host") || "";
  redirect(`https://${host}/session?return=${encodeURIComponent(`https://${host}${path}`)}`);
}
