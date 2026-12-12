import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://standwithopensource.com"),
  title: { default: "Stand With Open Source", template: "%s · Stand With Open Source" },
  description:
    "Where every member of Congress stands on AI bills that affect open-source AI, with every position linked to its source.",
};

const NAV = [
  { href: "/politicians", label: "Politicians" },
  { href: "/bills/trace-act", label: "TRACE Act" },
  { href: "/bills/safe-ai-act", label: "SAFE AI Act" },
  { href: "/find", label: "Find your rep" },
  { href: "/methodology", label: "Methodology" },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-stone-50 text-stone-900">
        <header className="border-b border-stone-200 bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
            <Link href="/" className="flex items-center gap-2 font-bold tracking-tight">
              <span aria-hidden className="grid h-7 w-7 place-items-center rounded-md bg-violet-700 text-sm text-white">{"{ }"}</span>
              Stand With Open Source
            </Link>
            <nav className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-stone-600">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="hover:text-stone-900">{n.label}</Link>
              ))}
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="mt-16 border-t border-stone-200 bg-white">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 text-sm text-stone-600 sm:grid-cols-3">
            <div>
              <p className="font-semibold text-stone-900">Stand With Open Source</p>
              <p className="mt-1">
                We advocate for open-source AI. Member positions are a neutral record: each one links
                to the member&apos;s own words or official record.
              </p>
            </div>
            <div>
              <p className="font-semibold text-stone-900">Data</p>
              <ul className="mt-1 space-y-1">
                <li>Members: <a className="underline" href="https://github.com/unitedstates/congress-legislators">congress-legislators</a></li>
                <li>Bills and votes: Congress.gov</li>
                <li>Floor statements: Congressional Record</li>
              </ul>
            </div>
            <div>
              <p className="font-semibold text-stone-900">Help us stay accurate</p>
              <ul className="mt-1 space-y-1">
                <li><Link className="underline" href="/submit">Submit a statement we missed</Link></li>
                <li><Link className="underline" href="/methodology">How we determine positions</Link></li>
              </ul>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
