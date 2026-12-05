# StateSync — Demo Video Script (Max 5 Minutes)

**Target Duration:** 4:30 | **Challenge:** SNH-WD-01

---

### [0:00 – 0:30] Hook & Landing Page
- **Screen:** Open `/` (StateSync Landing Page). Highlight headline: *"Your work. Your flow. Every device."*
- **Narration:** "Modern web apps save your files, but they forget your flow—your selected widget, unsaved notes, scroll position, and workflow stage. StateSync solves this with a local-first StateSync Engine. Let's launch the interactive demo."
- **Action:** Click **Launch Interactive Demo** → lands in `/editor`.

### [0:30 – 1:15] Dashboard Editing & Browser Refresh Recovery
- **Screen:** In `/editor`, select a KPI widget, change its color in the Widget Inspector, type an unsaved note in **Global Unsaved Draft Notes**, and drag-reorder a widget.
- **Narration:** "Every interaction updates the UI immediately, persists to IndexedDB, and syncs incrementally to MongoDB. Notice the 'All changes synced (rev X)' badge. Now let's hard-refresh the browser."
- **Action:** Press `Ctrl+R` / Reload. Show that the selected widget, color, order, and unsaved draft text are immediately reconstructed.

### [1:15 – 2:00] Multi-Stage Workflow & Cross-Device Recovery
- **Screen:** Navigate to `/workflow`. Fill in Project Details and advance to **Stage 3: Widget Configuration**.
- **Narration:** "Now suppose I leave in the middle of Stage 3 on my laptop and open my tablet."
- **Action:** Open a second browser window/context (mobile viewport), sign in with the 1-Click Demo Account → lands on `/resume` showing the **Resume Workspace** card → click **Reconstruct Workspace** → opens `/workflow` at Stage 3 with all inputs intact.

### [2:00 – 2:55] Offline Editing & Automatic Reconnection
- **Screen:** Open DevTools Network → **Offline** (or disconnect network) on Device A.
- **Narration:** "Let's lose internet connectivity. StateSync switches to 'Working offline — changes saved locally'. I can still add a widget, edit notes, and even refresh the page offline—everything is safely queued in IndexedDB."
- **Action:** Edit notes while offline, refresh page, then restore network (**Online**). Show badge transition: *Reconnecting → Synchronizing pending changes → All changes synced*.

### [2:55 – 3:50] Concurrent Conflict Detection & Resolution
- **Screen:** Simulate simultaneous editing on Device A and Device B on the same widget title while out of sync, then open `/conflicts` (**Conflict Resolution Center**).
- **Narration:** "When two devices edit different fields, StateSync auto-merges them. When both edit the exact same field from an outdated revision, StateSync never silently discards work—it preserves both versions in the Conflict Resolution Center."
- **Action:** Click **Apply Merged** (or Keep Local/Remote) and show the workspace immediately reconciling.

### [3:50 – 4:30] State Timeline, Diagnostics & Wrap-Up
- **Screen:** Open `/history` (**State Timeline**) and click **Restore Version** on an earlier snapshot. Briefly show `/diagnostics` (**Sync Diagnostics**).
- **Narration:** "Time Travel restores any snapshot non-destructively as a new revision. And our Synchronization Diagnostics panel exposes real latency, payload size, and revision telemetry. StateSync: Your work. Your flow. Every device."
