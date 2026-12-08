import { useId, type ReactNode } from "react";
import styles from "./AccountPerks.module.scss";

export type PerkIcon = "calendar" | "key" | "person" | "clock" | "mail";

/* Um item da lista: o ícone e a frase. */
export type Perk = { icon: PerkIcon; text: string };

type AccountPerksProps = { kicker: string; items: readonly Perk[] };

/* Os desenhos de traço fino, no mesmo traço dos outros ícones do painel. */
const ICONS: Record<PerkIcon, ReactNode> = {
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15" rx="2" />
      <path d="M3.5 9.5h17M8 3v4M16 3v4" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="12" r="3.6" />
      <path d="M11.6 12H20.5M17.5 12v3M20.5 12v2.4" />
    </>
  ),
  person: (
    <>
      <circle cx="12" cy="8.5" r="3.6" />
      <path d="M5 20c.8-3.6 3.6-5.6 7-5.6s6.2 2 7 5.6" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2" />
      <path d="m3.8 7 8.2 6 8.2-6" />
    </>
  ),
};

/*
 * Uma lista curta com ícones, no lugar da foto (protótipo v4): o que a conta
 * oferece, no Entrar; o que vale saber, no Esqueci a senha e no E-mail
 * enviado. O título da lista dá nome a ela para o leitor de tela.
 */
export default function AccountPerks({ kicker, items }: AccountPerksProps) {
  const kickerId = useId();

  return (
    <div className={styles.root}>
      <p id={kickerId} className={styles.kicker}>
        {kicker}
      </p>
      <ul className={styles.list} aria-labelledby={kickerId}>
        {items.map(({ icon, text }) => (
          <li key={text} className={styles.item}>
            <span className={styles.icon}>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                focusable="false"
              >
                {ICONS[icon]}
              </svg>
            </span>
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
