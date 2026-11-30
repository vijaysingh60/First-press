import type { SocialPost } from "@/db/schema";
import { timeAgo } from "@/lib/format";

const TONE: Record<SocialPost["status"], string> = {
  queued: "bg-sky-100 text-sky-900",
  posting: "bg-sky-100 text-sky-900",
  posted: "bg-emerald-100 text-emerald-900",
  failed: "bg-red-100 text-red-900",
  cancelled: "bg-zinc-100 text-zinc-700",
};

const time = new Intl.DateTimeFormat("en-IN", {
  hour: "numeric",
  minute: "2-digit",
  day: "numeric",
  month: "short",
  timeZone: "Asia/Kolkata",
});

export function PostStatus({ post }: { post: SocialPost }) {
  const when =
    post.status === "posted" && post.postedAt
      ? timeAgo(post.postedAt)
      : post.status === "queued"
        ? post.scheduledFor <= new Date()
          ? "due now"
          : `at ${time.format(post.scheduledFor)} IST`
        : null;
  return (
    <span className="flex items-center gap-1.5 text-xs">
      <span className={`rounded px-1.5 py-0.5 font-semibold ${TONE[post.status]}`}>{post.status}</span>
      {post.dryRun && <span className="text-amber-700">dry run</span>}
      {when && <span className="text-muted">{when}</span>}
    </span>
  );
}
