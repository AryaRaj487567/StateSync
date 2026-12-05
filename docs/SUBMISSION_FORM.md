# StateSync — Hackathon Submission Form Content

## Form Fields

### Problem Statement
Modern web applications lose user operational context whenever users switch devices, lose internet connectivity, close browsers, switch tabs, or encounter crashes. Traditional autosave mechanisms persist documents or raw records, but fail to reconstruct the user's complete working environment—including selected components, unsaved draft text, active multi-stage workflow steps, viewport scroll anchors, temporary calculations, and undo history.

### Proposed Solution
StateSync is a local-first, cross-device intelligent workspace platform powered by a reusable StateSync Engine (`@statesync/shared`). Every meaningful user interaction is captured across 18 operational state categories (strictly excluding secrets and tokens), persisted immediately to IndexedDB (Dexie.js), queued as uniquely identified idempotent mutations, and synchronized over REST and Socket.IO to MongoDB with server-authoritative revisioning. Disjoint concurrent edits auto-merge automatically, while same-field collisions preserve both versions in a Conflict Resolution Center.

### Technologies Used
React, Vite, TypeScript, Tailwind CSS, Zustand, React Router, Framer Motion, Lucide React, Recharts, dnd-kit, Dexie.js, Vite PWA, Node.js, Express.js, Socket.IO, Zod, MongoDB, Mongoose, bcryptjs, JWT, Vitest, Supertest, Playwright, Docker

### Project Description
StateSync ("Websites That Resume Themselves", Challenge SNH-WD-01) demonstrates seamless cross-device operational state reconstruction through a full-stack interactive drag-and-drop dashboard builder, a 5-stage workflow wizard, an offline-first mutation queue with exponential backoff, real-time Socket.IO synchronization, a Conflict Resolution Center, a non-destructive State Timeline for time-travel recovery, Cross-Device Session Management, and a live Synchronization Diagnostics panel.

---

## Submission Checklist
- [ ] **Registration ID:** `<Enter your official registration ID>`
- [ ] **Project ID:** `<Enter your official project ID>`
- [ ] **Full Name / Email / Mobile:** `<Enter participant details>`
- [ ] **PPT (Google Drive Link):** `<Upload docs/PRESENTATION.md or exported PDF/PPTX to Google Drive with public view access>`
- [ ] **GitHub / Source Code Repository Link:** `<Push repository to GitHub and paste URL>`
- [ ] **Demo Video Link (max 5 min):** `<Record following docs/DEMO_SCRIPT.md, upload to YouTube/Drive, and paste URL>`
