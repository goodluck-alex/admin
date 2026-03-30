export function ListEmpty({ message = "No rows match your filters." }: { message?: string }) {
  return (
    <p className="mt-6 rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-4 py-10 text-center text-sm text-zinc-600 dark:border-zinc-600 dark:bg-zinc-900/40 dark:text-zinc-400">
      {message}
    </p>
  );
}
