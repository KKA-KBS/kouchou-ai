"use client";

import { useEffect, useState } from "react";

type SessionMe = {
  tenantId: string | null;
  displayName: string | null;
  role: string | null;
  count: number;
};

// プラットフォームは同じ親ドメインの platform.{domain} にある（view.{domain} → platform.{domain}）。
// ローカル起動のようにサブドメインが無いときは戻り先が分からないので出さない。
function platformHome(tenantId: string): string | null {
  const parts = window.location.hostname.split(".");
  if (parts.length < 3) return null;
  return `${window.location.protocol}//platform.${parts.slice(1).join(".")}/${encodeURIComponent(tenantId)}`;
}

export function SessionBar() {
  const [session, setSession] = useState<SessionMe | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const response = await fetch("/session/me", { credentials: "include" });
        if (!response.ok) return;
        setSession((await response.json()) as SessionMe);
      } catch {
        // ローカル起動では選択画面が無い
      }
    };
    load();
  }, []);

  if (!session?.tenantId) return null;
  const home = platformHome(session.tenantId);
  // 一般ユーザーにはログインを意識させないため、テナントとログアウトは管理者にだけ出す。
  const admin = session.role === "tenant-admin";
  if (!home && !admin) return null;
  const returnTo = encodeURIComponent(window.location.href);

  return (
    <nav
      aria-label="テナント"
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "16px",
        padding: "12px 24px",
        fontSize: "14px",
      }}
    >
      {home ? <a href={home}>← みんなの声に戻る</a> : <span />}
      {admin ? (
        <span style={{ display: "flex", gap: "16px" }}>
          <span>{session.displayName}</span>
          {session.count > 1 ? <a href={`/session?switch=1&return=${returnTo}`}>切り替える</a> : null}
          <a href="/logout">ログアウト</a>
        </span>
      ) : null}
    </nav>
  );
}
