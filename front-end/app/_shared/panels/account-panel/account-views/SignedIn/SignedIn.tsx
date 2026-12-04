"use client";

import type { AccountView } from "../../account-utils/account-views";
import { useAuth } from "@/app/_shared/auth/AuthProvider/AuthProvider";
import { initials } from "@/app/_shared/auth/auth-utils";
import AccountShowcase from "../../AccountShowcase/AccountShowcase";
import styles from "./SignedIn.module.scss";

type ViewProps = { onNavigate: (view: AccountView) => void };

/*
 * A próxima estadia. O back-end ainda não lista as reservas de quem entrou,
 * então o cartão não inventa suíte nem datas: diz que não há estadia marcada
 * e aponta onde ficam as suítes. Quando a lista existir, o cartão mostra a
 * reserva mais próxima no lugar deste texto.
 */
const NO_STAY = {
  photo: "aerial-sunset",
  title: "Nenhuma estadia marcada",
  text: "As suítes, as diárias e o que cada uma tem estão na página inicial.",
} as const;

const ITEMS = [
  { label: "Minhas reservas", summary: "Datas, suíte e pagamento de cada estadia." },
  { label: "Dados da conta", summary: "Nome, CPF, e-mail, telefone e senha." },
] as const;

function IconArrow() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      aria-hidden="true"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export default function SignedIn({ onNavigate }: ViewProps) {
  const { guest } = useAuth();

  if (!guest) return null;

  return (
    <div className={styles.root}>
      <div className={styles.profile}>
        <span className={styles.avatar} aria-hidden="true">
          {initials(guest.name)}
        </span>
        <div className={styles.who}>
          <span className={styles.name}>{guest.name}</span>
          <span className={styles.email}>{guest.email}</span>
        </div>
      </div>

      <AccountShowcase photo={NO_STAY.photo} eyebrow="Próxima estadia" title={NO_STAY.title}>
        <span className={styles.empty}>{NO_STAY.text}</span>
      </AccountShowcase>

      <ul className={styles.list}>
        {ITEMS.map((item) => (
          <li key={item.label}>
            <button type="button" className={styles.item}>
              <span className={styles.itemText}>
                <span className={styles.itemLabel}>{item.label}</span>
                <span className={styles.itemSummary}>{item.summary}</span>
              </span>
              <IconArrow />
            </button>
          </li>
        ))}
      </ul>

      <button
        type="button"
        className={styles.secondary}
        onClick={() => onNavigate("signIn")}
      >
        Sair
      </button>
    </div>
  );
}
