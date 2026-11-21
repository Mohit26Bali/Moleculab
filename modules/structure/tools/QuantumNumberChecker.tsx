"use client";

import { useState } from "react";
import { checkQuantumNumbers, electronsInShell, nodeCounts, orbitalName, orbitalsInSubshell } from "@/chem-engine/structure/orbitals";
import { Lines, NumField, Pills, Problem, parseNum } from "./fields";

/** Is (n, l, m_l, m_s) allowed? If not, which rule fails; if so, what orbital it is. */
export function QuantumNumberChecker() {
  const [n, setN] = useState("3");
  const [l, setL] = useState("2");
  const [ml, setMl] = useState("-1");
  const [ms, setMs] = useState<"up" | "down" | "none">("up");
  const N = parseNum(n);
  const L = parseNum(l);
  const check = N > 1000 ? { ok: false as const, reason: "n up to 1000 here (the course needs n = 1 to 7)." } : checkQuantumNumbers(N, L, parseNum(ml), ms === "none" ? undefined : ms === "up" ? 0.5 : -0.5);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-4">
        <NumField id="qn-n" label="n" value={n} onChange={setN} width="w-14" />
        <NumField id="qn-l" label="l" value={l} onChange={setL} width="w-14" />
        <NumField id="qn-ml" label="m_l" value={ml} onChange={setMl} width="w-14" />
      </div>
      <Pills
        label="m_s"
        options={[
          { id: "up", label: "m_s = +½" },
          { id: "down", label: "m_s = −½" },
          { id: "none", label: "no m_s (an orbital)" },
        ]}
        value={ms}
        onChange={setMs}
      />
      {check.ok ? (
        <Lines
          lines={[
            { text: `✓ Allowed: ${ms === "none" ? "one orbital of" : "one electron in"} the ${check.name} subshell`, strong: true },
            { text: `${check.name}: ${orbitalsInSubshell(L)} orbital${L ? "s" : ""}; nodes: ${nodeCounts(N, L).radial} radial, ${nodeCounts(N, L).angular} angular (n − 1 = ${N - 1} in all)` },
            { text: `shell n = ${N}: ${N <= 10 ? Array.from({ length: N }, (_, k) => orbitalName(N, k)).join(", ") : `${N} subshells (l = 0 to ${N - 1})`}; ${N * N} orbitals, up to ${electronsInShell(N)} electrons`, muted: true },
          ]}
        />
      ) : (
        <Problem>✗ Not allowed. {check.reason}</Problem>
      )}
    </div>
  );
}
