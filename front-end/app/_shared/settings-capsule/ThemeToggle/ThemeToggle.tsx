"use client";

import { useEffect, useState, type MouseEvent } from "react";
import {
  applyTheme,
  currentTheme,
  isThemeBusy,
  onThemeBusy,
  onThemeChange,
  savedTheme,
  switchTheme,
  systemTheme,
  type Theme,
} from "@/app/_shared/lib/theme/theme-switch";
import styles from "./ThemeToggle.module.scss";

function IconMoon() {
  return (
    <svg
      className={styles.moon}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      aria-hidden="true"
    >
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
    </svg>
  );
}

function IconSun() {
  return (
    <svg
      className={styles.sun}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" />
    </svg>
  );
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setTheme(currentTheme());
    setBusy(isThemeBusy());
    const stopBusy = onThemeBusy(setBusy);
    // A conta também troca o tema (no login): o ícone acompanha.
    const stopTheme = onThemeChange((next) => setTheme(next));

    // Sem escolha salva, o tema segue o do sistema, também quando ele muda.
    const system = window.matchMedia("(prefers-color-scheme: dark)");
    const follow = () => {
      if (savedTheme()) return;
      const next = systemTheme();
      applyTheme(next, false);
      setTheme(next);
    };
    system.addEventListener("change", follow);
    return () => {
      stopBusy();
      stopTheme();
      system.removeEventListener("change", follow);
    };
  }, []);

  function toggleTheme(event: MouseEvent<HTMLButtonElement>) {
    const next: Theme = theme === "dark" ? "light" : "dark";
    // Outra troca ainda no ar: o clique é ignorado.
    if (switchTheme(next, event.currentTarget)) setTheme(next);
  }

  const label = theme === "dark" ? "Tema claro" : "Tema escuro";

  return (
    <div className={styles.root}>
      <button
        type="button"
        className={styles.button}
        aria-label={label}
        aria-disabled={busy || undefined}
        data-theme-control=""
        onClick={toggleTheme}
      >
        <span className={styles.icon}>
          <IconMoon />
          <IconSun />
        </span>
        <span className={styles.text}>Tema</span>
      </button>
    </div>
  );
}
