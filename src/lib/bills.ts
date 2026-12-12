// Source of truth for the bills we track. Seeded into the `bills` table by scripts/seed.ts.
// Summaries are neutral descriptions of the draft text; advocacy belongs in `our_take`.

export type BillSeed = {
  id: string;
  short_title: string;
  official_title: string;
  sponsor_bioguide: string;
  status: string;
  draft_url: string;
  draft_date: string; // date on the draft text (or the PDF's creation date if undated)
  summary: string;
  open_source_impact: string;
  our_take: string | null; // null renders "Coming soon"
  keywords: string[]; // a match suggests an explicit reference
  related_keywords: string[]; // a match suggests the same policy area
};

export const BILLS: BillSeed[] = [
  {
    id: "trace-act",
    short_title: "TRACE Act",
    official_title:
      "To require covered platforms to collect and maintain registration information from users who upload or download certain artificial intelligence models, agents, and tools, and for other purposes.",
    sponsor_bioguide: "G000583", // Rep. Josh Gottheimer
    status: "draft",
    draft_date: "2026-12-07",
    draft_url:
      "https://d12t4t5x3vyizu.cloudfront.net/gottheimer.house.gov/uploads/2026/12/TRACE_Act_xml.pdf",
    summary:
      "Requires online platforms that host AI models to collect identity information before anyone uploads or downloads a \"covered model\": name, country, affiliation, verified email and phone for downloaders; government ID or corporate formation documents and beneficial owners for uploaders. Covered models are foundation models, AI agents and tools developed by, or derived from models of, a foreign entity of concern, above a parameter threshold set by the Secretary of Commerce, designated by the Secretary, or declared as trained for offensive cyber or CBRN weapons use. Includes data protection limits on the collected information and fines of up to $50,000 per platform violation and $10,000 for false user information.",
    open_source_impact:
      "Applies to public model-hosting platforms, and to fine-tunes, distillations, merges and quantizations derived from covered foundation models (Sec. 2(f)(5), (f)(8)). Downloading a covered model would require identity registration.",
    our_take: null,
    keywords: ["TRACE Act", "T.R.A.C.E. Act"],
    related_keywords: [
      "foundation model",
      "open-weight",
      "open weight",
      "open-source AI",
      "open source AI",
      "model weights",
      "foreign entity of concern",
      "Chinese AI model",
      "DeepSeek",
      "Hugging Face",
      "AI model download",
      "know your customer",
    ],
  },
  {
    id: "safe-ai-act",
    short_title: "SAFE AI Act",
    official_title:
      "Safe and Accountable Federal Evaluations on Artificial Intelligence Act: to provide for Federal oversight of the development and deployment of frontier artificial intelligence, and for other purposes.",
    sponsor_bioguide: "J000305", // Rep. Sara Jacobs
    status: "draft",
    draft_date: "2026-12-01",
    draft_url: "https://sarajacobs.house.gov/imo/media/doc/safe_ai_act.pdf",
    summary:
      "Establishes a Center for AI Standards and Innovation (CAISI) to oversee developers of frontier models (trained with at least 10^26 operations) that spend at least $100 million a year on training. Requires minimum federal safety requirements, published frontier safety frameworks, notice and evaluation before deployment, continuous monitoring and examination, incident reporting and whistleblower protections, emergency enforcement powers, and civil liability for injuries to third parties.",
    open_source_impact:
      "Requires capability evaluations before a covered developer releases frontier model weights, accounting for the irreversibility of release (Sec. 205(g)), and can bar a weight release while findings are being remediated (Sec. 703). Models derived from a frontier model are presumed to be frontier models, and derived-model developers spending $10 million or more become covered developers (Sec. 4(a)(3), 4(b)(4)). Restrictions on weight release must be based on model capabilities (Sec. 205(g)(2)).",
    our_take: null,
    keywords: [
      "SAFE AI Act",
      "Safe and Accountable Federal Evaluations",
    ],
    related_keywords: [
      "frontier model",
      "frontier AI",
      "Center for AI Standards and Innovation",
      "CAISI",
      "AI safety framework",
      "model weights",
      "open-weight",
      "open-source AI",
      "AI liability",
    ],
  },
];
