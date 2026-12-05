"use client";

import { useState } from "react";
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  isWithinQuietHours,
  notificationPreferencesSchema,
  type NotificationPreferences,
} from "../model";

const STORAGE_KEY = "medicaltrack.notification_prefs.v1";

function loadStoredPrefs(): NotificationPreferences {
  if (typeof window === "undefined") return DEFAULT_NOTIFICATION_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_NOTIFICATION_PREFERENCES;
    const parsed = notificationPreferencesSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : DEFAULT_NOTIFICATION_PREFERENCES;
  } catch {
    return DEFAULT_NOTIFICATION_PREFERENCES;
  }
}

export function QuietHoursPanel() {
  const [prefs, setPrefs] = useState<NotificationPreferences>(() => loadStoredPrefs());
  const [saved, setSaved] = useState(false);

  const currentHour = new Date().getHours();
  const inQuietHours = isWithinQuietHours(currentHour, prefs);

  function updatePrefs(next: NotificationPreferences) {
    setPrefs(next);
    setSaved(false);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setSaved(true);
    } catch {
      // Ignore storage quota errors in restricted browsing modes.
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-950">
            Notification preferences &amp; quiet hours
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Set quiet hours for post-call rest and choose whether email digests are enabled.
          </p>
        </div>
        {inQuietHours && (
          <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-1 text-xs font-medium text-amber-900">
            Quiet hours active now
          </span>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 text-sm">
        <label className="flex items-center gap-2.5 text-slate-800">
          <input
            type="checkbox"
            checked={prefs.inAppAlerts}
            onChange={(e) => updatePrefs({ ...prefs, inAppAlerts: e.target.checked })}
            className="h-4 w-4 rounded border-slate-300"
          />
          <span>Show in-app burnout &amp; recovery alerts</span>
        </label>

        <label className="flex items-center gap-2.5 text-slate-800">
          <input
            type="checkbox"
            checked={prefs.emailDigestEnabled}
            onChange={(e) => updatePrefs({ ...prefs, emailDigestEnabled: e.target.checked })}
            className="h-4 w-4 rounded border-slate-300"
          />
          <span>Allow on-demand email alert digests</span>
        </label>

        <label className="flex items-center gap-2.5 text-slate-800">
          <input
            type="checkbox"
            checked={prefs.quietHoursEnabled}
            onChange={(e) => updatePrefs({ ...prefs, quietHoursEnabled: e.target.checked })}
            className="h-4 w-4 rounded border-slate-300"
          />
          <span>Enable quiet hours</span>
        </label>

        {prefs.quietHoursEnabled && (
          <div className="flex items-center gap-2 text-xs text-slate-700">
            <label className="flex items-center gap-1.5">
              <span>From</span>
              <input
                type="number"
                min={0}
                max={23}
                value={prefs.quietStartHour}
                onChange={(e) =>
                  updatePrefs({
                    ...prefs,
                    quietStartHour: Math.max(0, Math.min(23, Number(e.target.value) || 0)),
                  })
                }
                className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-sm text-slate-900"
              />
              <span>:00</span>
            </label>
            <label className="flex items-center gap-1.5">
              <span>to</span>
              <input
                type="number"
                min={0}
                max={23}
                value={prefs.quietEndHour}
                onChange={(e) =>
                  updatePrefs({
                    ...prefs,
                    quietEndHour: Math.max(0, Math.min(23, Number(e.target.value) || 0)),
                  })
                }
                className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-sm text-slate-900"
              />
              <span>:00</span>
            </label>
          </div>
        )}
      </div>

      {saved && (
        <p className="text-xs font-medium text-teal-800">
          Notification preferences saved locally.
        </p>
      )}
    </section>
  );
}
