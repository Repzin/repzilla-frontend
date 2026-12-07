export function ThemeProbe({ app, mode }: { app: string; mode: string }) {
  return (
    <main className="min-h-dvh bg-canvas p-8 text-ink">
      <div className="max-w-md rounded-card border border-line bg-surface p-5 shadow-card">
        <h1 className="font-display text-3xl font-extrabold tracking-tight">
          Repzin {app}. <span className="text-muted">Phase 0.</span>
        </h1>
        <p className="mt-2 text-ink-2">Mode: {mode}</p>
        <button
          type="button"
          className="mt-4 h-(--button-h) rounded-(--button-radius) bg-(--button-primary-bg) px-5 font-semibold text-(--button-primary-label) hover:bg-(--button-primary-bg-hover) hover:text-(--button-primary-label-hover)"
          onClick={() => {
            const html = document.documentElement;
            html.dataset.theme = html.dataset.theme === 'light' ? 'dark' : 'light';
          }}
        >
          Toggle Night / Day
        </button>
      </div>
    </main>
  );
}
