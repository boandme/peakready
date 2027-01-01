import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found · PeakReady" };

export default function NotFound() {
  return (
    <div className="min-h-[70vh] bg-grass px-4 py-16 text-white sm:px-6">
      <h1 className="text-[34px] sm:text-[44px]">Out of play</h1>
      <p className="mt-2 text-[20px] font-semibold">Page not found.</p>
      <p className="mt-3 max-w-3xl text-lg">There is no page at this address. It may have been mistyped, or the link may be from an older version of the site.</p>
      <div className="mt-8 flex flex-wrap items-center gap-5">
        <Link href="/check" className="btn btn-bib px-6 text-lg">Check a session</Link>
        <Link href="/" className="py-2 font-semibold text-white underline hover:decoration-2">Go to the home page</Link>
      </div>
    </div>
  );
}
