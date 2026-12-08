import type { ReactNode } from "react";
import styles from "./StatusPage.module.scss";

type StatusPageProps = {
  title: string;
  message: string;
  /* Os caminhos de saída (voltar ao início, tentar de novo). */
  children: ReactNode;
};

/*
 * O cartão das páginas de exceção (endereço que não existe, erro ao abrir),
 * no mesmo desenho das páginas curtas abertas por um link (/pix,
 * /confirmar-email): o header e o tema continuam os do site, e sempre há
 * um caminho de volta.
 */
export default function StatusPage({ title, message, children }: StatusPageProps) {
  return (
    <main id="conteudo" className={styles.root}>
      <div className={styles.card}>
        <p className={styles.eyebrow}>Aegir · Milos</p>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.message}>{message}</p>
        <div className={styles.actions}>{children}</div>
      </div>
    </main>
  );
}
