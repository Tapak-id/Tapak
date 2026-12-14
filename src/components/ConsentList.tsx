"use client";
import { useState } from "react";
import type { Consent } from "@/lib/types";
import { Badge, Card } from "./ui";

export function ConsentList({ initial }: { initial: Consent[] }) {
  const [items, setItems] = useState(initial);
  const revoke = (i: number) => setItems((s) => s.map((c, n) => (n === i ? { ...c, revoked: true } : c)));
  return (
    <ul className="space-y-3">
      {items.map((c, i) => (
        <li key={c.funder}>
          <Card className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold">{c.funder}</p>
              <p className="text-sm text-muted">Berlaku sampai {c.expiresAt}. Data sensitif tersamar.</p>
            </div>
            {c.revoked ? (
              <Badge tone="bad">Dicabut</Badge>
            ) : (
              <button type="button" onClick={() => revoke(i)} className="tap rounded-xl border border-bad px-4 py-2 text-sm font-semibold text-bad hover:bg-red-50">
                Cabut akses
              </button>
            )}
          </Card>
        </li>
      ))}
      <li className="text-sm text-muted">Pencabutan menghentikan versi dan ekspor baru untuk pendana tersebut.</li>
    </ul>
  );
}
