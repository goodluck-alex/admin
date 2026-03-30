"use client";

import Link from "next/link";

type Props = {
  page: number;
  totalPages: number;
  buildHref: (nextPage: number) => string;
};

export function ListPagination({ page, totalPages, buildHref }: Props) {
  if (totalPages <= 1) return null;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
      <span className="text-zinc-500">
        Page {page} of {totalPages}
      </span>
      {page > 1 ? (
        <Link
          href={buildHref(page - 1)}
          className="rounded-lg border border-zinc-300 px-3 py-1 font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          Previous
        </Link>
      ) : null}
      {page < totalPages ? (
        <Link
          href={buildHref(page + 1)}
          className="rounded-lg border border-zinc-300 px-3 py-1 font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          Next
        </Link>
      ) : null}
    </div>
  );
}
