"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";

export function PaymentSubNav() {
  const params = useParams();
  const pathname = usePathname();
  const id = String(params.id || "");
  if (!id) return null;

  const onTrace = pathname.includes("/trace");
  const tabClass = (active: boolean) =>
    `-mb-px border-b-2 px-3 py-2 font-medium ${
      active
        ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400"
        : "border-transparent text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
    }`;

  return (
    <nav className="mb-6 flex gap-1 border-b border-zinc-200 text-sm dark:border-zinc-800">
      <Link href={`/payments/${id}`} className={tabClass(!onTrace)}>
        Detail
      </Link>
      <Link href={`/payments/${id}/trace`} className={tabClass(onTrace)}>
        Trace
      </Link>
    </nav>
  );
}
