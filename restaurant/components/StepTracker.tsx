import type { Step } from "@/lib/progress";

// Vertical step tracker: finished steps get a tick, the current step is highlighted.
export function StepTracker({ steps, cancelled }: { steps: Step[]; cancelled: boolean }) {
  return (
    <ol className={`steps${cancelled ? " is-cancelled" : ""}`} aria-label="Progress">
      {steps.map((s, i) => {
        const state = cancelled ? "todo" : s.done ? "done" : s.current ? "current" : "todo";
        return (
          <li key={s.key} className={`step ${state}`} aria-current={state === "current" ? "step" : undefined}>
            <span className="step-dot" aria-hidden="true">{state === "done" ? "✓" : i + 1}</span>
            <div>
              <strong>{s.label}</strong>
              <p className="muted small">{s.hint}</p>
              {state === "done" && <span className="step-state">Completed</span>}
              {state === "current" && <span className="step-state now">In progress</span>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
