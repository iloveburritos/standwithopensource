"use client";

import { useState } from "react";
import type { Member } from "@/lib/types";

/** Official portrait, falling back to initials when no photo exists (e.g. newly sworn-in members). */
export function MemberPhoto({ member, className = "" }: { member: Member; className?: string }) {
  const [failed, setFailed] = useState(!member.image_url);
  if (failed) {
    return (
      <div className={`flex shrink-0 items-center justify-center rounded-md bg-stone-200 font-semibold text-stone-500 ${className}`}>
        {member.first_name[0]}
        {member.last_name[0]}
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={member.image_url!}
      alt={`Official portrait of ${member.full_name}`}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`shrink-0 rounded-md bg-stone-200 object-cover ${className}`}
    />
  );
}
