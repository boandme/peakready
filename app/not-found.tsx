import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found · PeakReady" };

export default function NotFound() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16">
      <h1 className="text-4xl font-bold">Page not found</h1>
      <p className="mt-3 max-w-3xl text-lg text-muted">There is no page at this address. It may have been mistyped, or the link may be from an older version of the site.</p>
      <div className="mt-8 flex flex-wrap items-center gap-5">
        <Link href="/check" className="btn btn-primary px-6 text-lg">Check a session</Link>
        <Link href="/" className="py-2 font-semibold underline hover:decoration-2">Go to the home page</Link>
      </div>
    </div>
  );
}
