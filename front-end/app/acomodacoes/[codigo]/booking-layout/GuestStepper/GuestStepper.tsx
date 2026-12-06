import styles from "./GuestStepper.module.scss";

type GuestStepperProps = {
  value: number;
  max: number;
  labelId: string;
  onChange: (value: number) => void;
};

/*
 * − n +. Nos limites o botão fica aria-disabled, e não disabled: um botão
 * disabled perde o foco no clique que o desligou, e quem usa teclado cairia
 * no começo da página.
 */
export default function GuestStepper({ value, max, labelId, onChange }: GuestStepperProps) {
  const atMin = value <= 1;
  const atMax = value >= max;

  return (
    <div className={styles.root} role="group" aria-labelledby={labelId}>
      <button
        type="button"
        className={styles.step}
        aria-label="Menos um hóspede"
        aria-disabled={atMin || undefined}
        onClick={() => !atMin && onChange(value - 1)}
      >
        −
      </button>
      <output className={styles.value} aria-live="polite">
        {value}
      </output>
      <button
        type="button"
        className={styles.step}
        aria-label="Mais um hóspede"
        aria-disabled={atMax || undefined}
        onClick={() => !atMax && onChange(value + 1)}
      >
        +
      </button>
    </div>
  );
}
