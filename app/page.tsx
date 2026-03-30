"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ADMIN_TOKEN_KEY } from "@/lib/api";

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem(ADMIN_TOKEN_KEY) : null;
    router.replace(token ? "/dashboard" : "/login");
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-100 text-zinc-500 dark:bg-zinc-950">
      Loading…
    </div>
  );
}
