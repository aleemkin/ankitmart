import { Search } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { cn } from "@/lib/utils.ts";

export function SearchBox({ className, autoFocus }: { className?: string; autoFocus?: boolean }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const [q, setQ] = useState(pathname === "/search" ? (params.get("q") ?? "") : "");

  useEffect(() => {
    if (pathname === "/search") setQ(params.get("q") ?? "");
  }, [pathname, params]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const text = q.trim();
    navigate(text ? `/search?q=${encodeURIComponent(text)}` : "/search");
  };

  return (
    <search className={cn("block", className)}>
      <form
        onSubmit={submit}
        className="flex h-12 items-center gap-2 rounded-2xl border bg-card pr-1.5 pl-3.5 shadow-[0_2px_10px_-4px_rgba(29,43,36,0.12)] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/25"
      >
        <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        <input
          type="search"
          aria-label="Search products"
          placeholder="Search for rice, milk, soap…"
          className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
          value={q}
          maxLength={60}
          // biome-ignore lint/a11y/noAutofocus: only the Search page asks for it, where typing is the point
          autoFocus={autoFocus}
          enterKeyHint="search"
          onChange={(e) => setQ(e.target.value)}
        />
        <button
          type="submit"
          className="h-9 shrink-0 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground transition-opacity hover:opacity-90 focus-ring"
        >
          Search
        </button>
      </form>
    </search>
  );
}
