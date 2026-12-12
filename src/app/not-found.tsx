import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="mt-2 text-stone-600">That member or page doesn&apos;t exist, or may have left office.</p>
      <Link href="/politicians" className="mt-6 inline-block font-semibold text-violet-700 hover:underline">Browse all members →</Link>
    </div>
  );
}
