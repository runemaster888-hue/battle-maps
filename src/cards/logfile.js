// The session as a text file. Pure: takes [[time, line]], gives Markdown.
export function sessionText(rows, { title = "Session log", locale } = {}) {
  if (!rows.length) return "";
  const day = (t) => new Date(t).toLocaleDateString(locale, { weekday: "long", month: "long", day: "numeric", year: "numeric" }), time = (t) => new Date(t).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });
  const out = [`# ${title}`]; let last = "", clock = "";
  for (const [t, l] of rows) {
    const d = day(t); if (d !== last) { out.push("", `## ${d}`); last = d; clock = ""; }
    const round = /^Round \d+: /.test(l), c = time(t);
    if (round) out.push("", `**${l.replace(/\.$/, "")}** (${c})`); else out.push(`- ${c === clock ? "" : `${c} `}${l}`);
    clock = c;
  }
  return `${out.join("\n")}\n`;
}
