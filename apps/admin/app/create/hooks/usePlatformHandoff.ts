"use client";

import { useEffect, useRef, useState } from "react";

// プラットフォーム（案件管理）から、新規作成に使う CSV などを受け取る。
// プラットフォームが ?from=platform を付けてこの画面を新しいタブで開き、postMessage で送ってくる。
// 受け取った値は、管理者が CSV ファイルを選んだのと同じ状態にするだけで、作成は管理者が行う。

export type PlatformHandoff = {
  csv: string;
  fileName: string;
  slug: string;
  title: string;
  intro: string;
  // CSV の見出しの並び。id、comment、属性の列
  columns: string[];
  attributeColumns: string[];
  count: number;
};

type Targets = {
  fill: (values: { input: string; question: string; intro: string }) => void;
  setCsv: (file: File | null) => void;
  setRecommended: (commentCount: number) => void;
  setCsvColumns: (columns: string[]) => void;
  setSelectedCommentColumn: (column: string) => void;
  setSelectedAttributeColumns: (columns: string[]) => void;
};

export type HandoffState = "none" | "waiting" | "received" | "failed";

// admin.ドメイン で動いていれば、送り元は platform.ドメイン だけを受け付ける。
// 手元で動かすときなどは NEXT_PUBLIC_PLATFORM_ORIGIN で指定する。
function platformOrigin(): string | null {
  if (process.env.NEXT_PUBLIC_PLATFORM_ORIGIN) return process.env.NEXT_PUBLIC_PLATFORM_ORIGIN.replace(/\/$/, "");
  const { protocol, hostname, port } = window.location;
  if (!hostname.startsWith("admin.")) return null;
  return `${protocol}//platform.${hostname.slice("admin.".length)}${port ? `:${port}` : ""}`;
}

function isHandoff(value: unknown): value is PlatformHandoff {
  const data = value as PlatformHandoff;
  return (
    !!data &&
    typeof data.csv === "string" &&
    typeof data.fileName === "string" &&
    typeof data.slug === "string" &&
    typeof data.title === "string" &&
    typeof data.count === "number" &&
    Array.isArray(data.columns) &&
    Array.isArray(data.attributeColumns)
  );
}

export function usePlatformHandoff(targets: Targets): { state: HandoffState; count: number } {
  const [state, setState] = useState<HandoffState>("none");
  const [count, setCount] = useState(0);
  const latest = useRef(targets);
  latest.current = targets;

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("from") !== "platform") return;
    const origin = platformOrigin();
    const opener = window.opener as Window | null;
    if (!origin || !opener) {
      setState("failed");
      return;
    }
    setState("waiting");

    let done = false;
    const onMessage = async (event: MessageEvent) => {
      if (done || event.origin !== origin || event.source !== opener) return;
      if (event.data?.type !== "kouchou-create-data" || !isHandoff(event.data.payload)) return;
      done = true;
      const data = event.data.payload as PlatformHandoff;
      const t = latest.current;
      t.fill({ input: data.slug, question: data.title, intro: data.intro || data.title });
      // ファイルを選んだときは CsvFileTab が解析して列とまとまりの数のおすすめを決める。
      // 受け取ったデータは列も件数も分かっているので、ここで同じ値を入れる。
      t.setCsv(new File([data.csv], data.fileName, { type: "text/csv" }));
      t.setRecommended(data.count);
      const columns = data.columns.filter((name) => name !== "id");
      latest.current.setCsvColumns(columns);
      latest.current.setSelectedCommentColumn("comment");
      latest.current.setSelectedAttributeColumns(data.attributeColumns.filter((name) => columns.includes(name)));
      setCount(data.count);
      setState("received");
      opener.postMessage({ type: "kouchou-create-received" }, origin);
    };
    window.addEventListener("message", onMessage);

    // プラットフォームの準備が後になることもあるので、受け取るまで何度か知らせる
    let tries = 0;
    const timer = window.setInterval(() => {
      if (done || tries >= 30) {
        window.clearInterval(timer);
        if (!done) setState("failed");
        return;
      }
      tries += 1;
      opener.postMessage({ type: "kouchou-create-ready" }, origin);
    }, 1000);
    opener.postMessage({ type: "kouchou-create-ready" }, origin);

    return () => {
      window.removeEventListener("message", onMessage);
      window.clearInterval(timer);
    };
  }, []);

  return { state, count };
}
