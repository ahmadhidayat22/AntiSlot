const comments = [
  { user: "Sarah_Creates", text: "Love this tutorial! So helpful 🙌", safe: true },
  { user: "g4mbl3_pr0m0", text: "🎰 WIN BIG at casino-link.xyz 💰💰💰", safe: false },
  { user: "DevMike", text: "Can you make a follow-up video?", safe: true },
  { user: "sl0ts_b0nus99", text: "Free spins!! Check my profile for link 🎲", safe: false },
  { user: "JennaPhoto", text: "This changed my workflow, thank you!", safe: true },
];

export const CommentMockup = () => (
  <div className="rounded-2xl border border-border bg-card/60 backdrop-blur p-4 space-y-3 shadow-2xl">
    <div className="flex items-center gap-2 mb-2 px-2">
      <div className="w-3 h-3 rounded-full bg-destructive/70" />
      <div className="w-3 h-3 rounded-full bg-yellow-500/70" />
      <div className="w-3 h-3 rounded-full bg-green-500/70" />
      <span className="ml-3 text-xs text-muted-foreground font-mono">CommentGuard AI — Live Feed</span>
    </div>
    {comments.map((c, i) => (
      <div
        key={i}
        className={`flex items-start gap-3 rounded-lg p-3 border transition-all ${
          c.safe
            ? "border-green-500/20 bg-green-500/5"
            : "border-destructive/30 bg-destructive/5"
        }`}
      >
        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
          c.safe ? "bg-green-500/20 text-green-400" : "bg-destructive/20 text-red-400"
        }`}>
          {c.user[0]}
        </div>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground font-medium">@{c.user}</p>
          <p className={`text-sm ${c.safe ? "text-foreground" : "text-red-400 line-through opacity-70"}`}>
            {c.text}
          </p>
        </div>
        <span className={`ml-auto text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
          c.safe ? "bg-green-500/20 text-green-400" : "bg-destructive/20 text-red-400"
        }`}>
          {c.safe ? "SAFE" : "SPAM"}
        </span>
      </div>
    ))}
  </div>
);
