import { ChevronDown } from "lucide-react";
import type { ProjectHealth } from "@/lib/health/engine";
import styles from "./focus-board.module.css";

export function HealthSummary({ health }: { health: ProjectHealth }) {
  return (
    <details className={styles.health}>
      <summary>
        <span>Project health</span>
        <span className={styles.healthStatus}>{health.status} · {health.score}/100</span>
        <ChevronDown size={14} />
      </summary>
      <ul>
        {health.categories.map((category) => (
          <li key={category.category}>
            <div><strong>{category.label}</strong><span>{category.score}</span></div>
            <progress className={styles.progress} max={100} value={category.score} aria-label={category.label} />
            <p className={styles.supportText}>{category.reason.text}</p>
          </li>
        ))}
      </ul>
    </details>
  );
}
