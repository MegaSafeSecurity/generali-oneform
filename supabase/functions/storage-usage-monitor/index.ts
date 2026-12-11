import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const PRIVATE_BUCKET = "private-application-files";
const CLEANUP_AGE_DAYS = 30;
const CLEANUP_BATCH_SIZE = 100;
const MAX_CLEANUP_BATCHES = 5;
const ALERT_COOLDOWN_MS = 24 * 60 * 60 * 1000;

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });

const constantTimeEqual = (left: string, right: string) => {
  const a = new TextEncoder().encode(left);
  const b = new TextEncoder().encode(right);
  let mismatch = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    mismatch |= (a[i] || 0) ^ (b[i] || 0);
  }
  return mismatch === 0;
};

const usageMetrics = async (admin: ReturnType<typeof createClient>) => {
  const { data, error } = await admin.rpc("generali_monitor_usage");
  if (error || !data || typeof data !== "object") {
    console.error(
      "quota metrics lookup failed",
      error?.code || "INVALID_METRICS",
    );
    throw new Error("QUOTA_METRICS_FAILED");
  }
  const metrics = data as Record<string, unknown>;
  const databaseBytes = Number(metrics.database_bytes);
  const storageBytes = Number(metrics.storage_bytes);
  if (
    !Number.isSafeInteger(databaseBytes) || databaseBytes < 0 ||
    !Number.isSafeInteger(storageBytes) || storageBytes < 0
  ) {
    throw new Error("QUOTA_METRICS_INVALID");
  }
  return { databaseBytes, storageBytes };
};

const percentUsed = (used: number, limit: number) => (used / limit) * 100;
const displaySize = (bytes: number) =>
  (bytes / (1024 * 1024)).toFixed(1) + " MB";

const sendThresholdAlert = async (
  admin: ReturnType<typeof createClient>,
  metric: "database" | "storage",
  alertPercent: number,
  currentPercent: number,
  usedBytes: number,
  limitBytes: number,
  cleanedCount: number,
) => {
  const level = alertPercent >= 95 ? 95 : alertPercent >= 80 ? 80 : 0;
  const { data: state, error: stateError } = await admin.from(
    "monitor_alert_state",
  )
    .select("last_sent_at,last_alert_level").eq("metric", metric).maybeSingle();
  if (stateError) throw new Error("ALERT_STATE_LOOKUP_FAILED");
  if (!level) {
    if (state?.last_alert_level) {
      const { error } = await admin.from("monitor_alert_state").upsert({
        metric,
        last_sent_at: state.last_sent_at,
        last_alert_level: 0,
      }, { onConflict: "metric" });
      if (error) throw new Error("ALERT_STATE_RESET_FAILED");
    }
    return false;
  }

  const lastSentAt = state?.last_sent_at
    ? new Date(state.last_sent_at).getTime()
    : 0;
  const escalated = level > Number(state?.last_alert_level || 0);
  const due = !lastSentAt || Date.now() - lastSentAt >= ALERT_COOLDOWN_MS;
  if (!escalated && !due) return false;

  const botToken = Deno.env.get("TELEGRAM_BOT_TOKEN")!;
  const chatId = Deno.env.get("TELEGRAM_CHAT_ID")!;
  const label = metric === "database" ? "Database" : "Storage";
  const message = [
    "Generali OneForm Supabase quota warning",
    `${label}: ${displaySize(usedBytes)} / ${displaySize(limitBytes)} (${
      currentPercent.toFixed(1)
    }%)`,
    `Peak reached this check: ${alertPercent.toFixed(1)}%`,
    `Alert level: ${level}%`,
    `Unreferenced old files removed: ${cleanedCount}`,
    "Uploads are not blocked by this monitor. Supabase may reject writes if a hard quota is exhausted.",
  ].join("\n");
  let telegram: Response;
  try {
    telegram = await fetch(
      "https://api.telegram.org/bot" + botToken + "/sendMessage",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
          disable_web_page_preview: true,
        }),
      },
    );
  } catch {
    console.error("Telegram alert request failed");
    throw new Error("TELEGRAM_ALERT_FAILED");
  }
  const result = await telegram.json().catch(() => ({}));
  if (!telegram.ok || result.ok !== true) {
    console.error("Telegram alert failed", telegram.status);
    throw new Error("TELEGRAM_ALERT_FAILED");
  }

  const { error: saveError } = await admin.from("monitor_alert_state").upsert({
    metric,
    last_sent_at: new Date().toISOString(),
    last_alert_level: level,
  }, { onConflict: "metric" });
  if (saveError) throw new Error("ALERT_STATE_SAVE_FAILED");
  return true;
};

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return json(405, { ok: false, code: "METHOD_NOT_ALLOWED" });
  }

  const url = Deno.env.get("SUPABASE_URL");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const expectedSecret = Deno.env.get("ONEFORM_MONITOR_TRIGGER_SECRET");
  const telegramToken = Deno.env.get("TELEGRAM_BOT_TOKEN");
  const telegramChatId = Deno.env.get("TELEGRAM_CHAT_ID");
  const databaseLimit = Number(Deno.env.get("SUPABASE_DB_LIMIT_BYTES") || "");
  const storageLimit = Number(
    Deno.env.get("SUPABASE_STORAGE_LIMIT_BYTES") || "",
  );
  if (
    !url || !service || !expectedSecret || !telegramToken || !telegramChatId ||
    !Number.isSafeInteger(databaseLimit) || databaseLimit <= 0 ||
    !Number.isSafeInteger(storageLimit) || storageLimit <= 0
  ) {
    return json(503, { ok: false, code: "MONITOR_NOT_CONFIGURED" });
  }
  const suppliedSecret = req.headers.get("x-oneform-monitor-secret") || "";
  if (!constantTimeEqual(suppliedSecret, expectedSecret)) {
    return json(401, { ok: false, code: "UNAUTHORIZED" });
  }

  const admin = createClient(url, service, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const before = await usageMetrics(admin).catch((error) => {
    console.error("quota monitor could not read usage", error.message);
    return null;
  });
  if (!before) return json(503, { ok: false, code: "QUOTA_METRICS_FAILED" });

  const cutoff = new Date(Date.now() - CLEANUP_AGE_DAYS * 24 * 60 * 60 * 1000)
    .toISOString();
  let cleanedCount = 0;
  let cleanupError = false;
  let cleanupTruncated = false;
  for (let batch = 0; batch < MAX_CLEANUP_BATCHES; batch++) {
    const { data: candidates, error } = await admin.rpc(
      "generali_monitor_orphan_storage",
      {
        p_cutoff: cutoff,
        p_limit: CLEANUP_BATCH_SIZE,
      },
    );
    if (error || !Array.isArray(candidates)) {
      console.error(
        "orphan storage lookup failed",
        error?.code || "INVALID_CANDIDATES",
      );
      cleanupError = true;
      break;
    }
    if (!candidates.length) break;
    if (
      batch === MAX_CLEANUP_BATCHES - 1 &&
      candidates.length === CLEANUP_BATCH_SIZE
    ) cleanupTruncated = true;

    for (
      let offset = 0;
      offset < candidates.length;
      offset += CLEANUP_BATCH_SIZE
    ) {
      const group = candidates.slice(offset, offset + CLEANUP_BATCH_SIZE);
      if (
        group.some((candidate) =>
          candidate.bucket_id !== PRIVATE_BUCKET ||
          typeof candidate.object_name !== "string" || !candidate.object_name
        )
      ) {
        console.error("orphan storage lookup returned an out-of-scope object");
        cleanupError = true;
        break;
      }
      const { error: removeError } = await admin.storage.from(PRIVATE_BUCKET)
        .remove(group.map((candidate) => candidate.object_name));
      if (removeError) {
        console.error(
          "orphan storage deletion failed",
          removeError.name || "STORAGE_DELETE_FAILED",
        );
        cleanupError = true;
        break;
      }
      cleanedCount += group.length;
    }
    if (cleanupError) break;
  }

  const after = await usageMetrics(admin).catch((error) => {
    console.error("quota monitor could not recheck usage", error.message);
    return null;
  });
  if (!after) {
    return json(503, { ok: false, code: "QUOTA_RECHECK_FAILED", cleanedCount });
  }

  const checks = [
    {
      metric: "database" as const,
      beforePercent: percentUsed(before.databaseBytes, databaseLimit),
      afterPercent: percentUsed(after.databaseBytes, databaseLimit),
      usedBytes: after.databaseBytes,
      limitBytes: databaseLimit,
    },
    {
      metric: "storage" as const,
      beforePercent: percentUsed(before.storageBytes, storageLimit),
      afterPercent: percentUsed(after.storageBytes, storageLimit),
      usedBytes: after.storageBytes,
      limitBytes: storageLimit,
    },
  ];
  try {
    for (const check of checks) {
      await sendThresholdAlert(
        admin,
        check.metric,
        Math.max(check.beforePercent, check.afterPercent),
        check.afterPercent,
        check.usedBytes,
        check.limitBytes,
        cleanedCount,
      );
    }
  } catch (error) {
    console.error(
      "quota monitor alert delivery failed",
      error instanceof Error ? error.message : "UNKNOWN",
    );
    return json(502, {
      ok: false,
      code: error instanceof Error ? error.message : "ALERT_DELIVERY_FAILED",
      cleanedCount,
    });
  }

  if (cleanupError) {
    return json(500, {
      ok: false,
      code: "ORPHAN_CLEANUP_FAILED",
      cleanedCount,
    });
  }
  return json(200, {
    ok: true,
    databasePercent: Number(checks[0].afterPercent.toFixed(2)),
    storagePercent: Number(checks[1].afterPercent.toFixed(2)),
    cleanedCount,
    cleanupTruncated,
  });
});
