import styles from "./DetailsButton.module.scss";

type DetailsButtonProps = {
  /* O nome da suíte, só para o leitor de tela ("Fotos e detalhes de …"). */
  name: string;
  onOpen: () => void;
  /* Avisa quando o ponteiro entra ou sai, para a foto da suíte reagir junto. */
  onHover?: (on: boolean) => void;
  className?: string;
};

/*
 * "Fotos e detalhes": abre o visualizador da suíte. É um botão de texto ao
 * lado do "Reservar", para o convite de reserva continuar sendo o principal.
 */
export default function DetailsButton({ name, onOpen, onHover, className = "" }: DetailsButtonProps) {
  return (
    <button
      type="button"
      className={`${styles.root} ${className}`}
      onClick={onOpen}
      onPointerEnter={() => onHover?.(true)}
      onPointerLeave={() => onHover?.(false)}
    >
      Fotos e detalhes
      <span className={styles.hidden}> de {name}</span>
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    </button>
  );
}
