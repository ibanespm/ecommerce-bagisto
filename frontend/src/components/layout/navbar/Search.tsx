"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createUrl } from "@/utils/helper";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";

export default function Search({
  search = false,
  setSearch,
  onClose,
}: {
  search: boolean;
  setSearch?: (value: boolean) => void;
  onClose?: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const onSearchPage = pathname?.includes("/search") ?? false;

  const inputRef = useRef<HTMLInputElement>(null);

  const [searchValue, setSearchValue] = useState(
    searchParams?.get("q") || ""
  );

  useEffect(() => {
    const handler = setTimeout(() => {
      const trimmed = searchValue.trim();
      const currentQuery = searchParams.get("q") || "";

      if (trimmed === currentQuery) return;

      const newParams = new URLSearchParams(searchParams.toString());
      if (trimmed === "") {
        if (!onSearchPage) return;
        newParams.delete("q");
      } else {
        newParams.set("q", searchValue);
      }

      router.push(createUrl("/search", newParams));
    }, 400);

    return () => clearTimeout(handler);
  }, [searchValue]);

  useEffect(() => {
    if (search && inputRef.current) {
      const input = inputRef.current;
      input.focus();
      const len = input.value.length;
      input.setSelectionRange(len, len);
    }
  }, [search]);

  const handleSubmit = () => {
    const trimmed = searchValue.trim();
    const newParams = new URLSearchParams(searchParams.toString());
    if (trimmed === "") {
      if (!onSearchPage) return;
      newParams.delete("q");
    } else {
      newParams.set("q", searchValue);
    }
    router.push(createUrl("/search", newParams));
    onClose?.();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSubmit();
    }
  };
  return (
  <div className="relative w-full mx-auto lg:max-w-[550px] xl:min-w-[516px] outline-none hover:outline-none">
      {setSearch && (
        <button
          onClick={() => setSearch(!search)}
          type="button"
          className="absolute bottom-0 left-1 top-0 flex w-9 cursor-pointer items-center justify-center border-r border-neutral-200 dark:border-neutral-700 md:hidden"
        >
          <ArrowLeftIcon className="size-5 stroke-neutral-500" />
        </button>
      )}

      <input
        ref={inputRef}
        value={searchValue}
        onChange={(e) => setSearchValue(e.target.value)}
        onKeyDown={handleKeyDown}
        autoComplete="off"
        className="input w-full rounded-lg border-2 border-brand-soft bg-surface-cool py-2.5 pl-4 pr-14 text-sm text-black outline-none transition placeholder:text-neutral-500 focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/15 dark:border-neutral-700 dark:bg-transparent dark:text-white dark:placeholder:text-neutral-400 md:pl-5"
        name="search"
        placeholder="Buscar trípodes, luces, micrófonos..."
        type="text"
      />

      <div
        onClick={handleSubmit}
        className="absolute bottom-1 right-1 top-1 flex w-10 cursor-pointer items-center justify-center rounded-md bg-brand text-white transition hover:bg-primary-strong"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth="1.5"
          className="size-5 stroke-white"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
          ></path>
        </svg>
      </div>
    </div>
  );
}
