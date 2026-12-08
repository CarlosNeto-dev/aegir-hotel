import styles from "./RevealButton.module.scss";

type RevealButtonProps = {
  /* A senha está à mostra. */
  pressed: boolean;
  onToggle: () => void;
  /* O que se mostra ("senha atual"), dito só ao leitor de tela; sem ele, só "Mostrar". */
  subject?: string;
  /* A aparência é de cada campo (o painel e Dados da conta desenham diferente). */
  className?: string;
};

/*
 * O "Mostrar" de um campo de senha, o mesmo no painel da conta, em
 * /redefinir-senha e em Dados da conta. O nome fica fixo ("Mostrar senha"):
 * ligado ou não, quem diz é o aria-pressed, para o leitor de tela não ouvir
 * um botão novo a cada toque.
 */
export default function RevealButton({ pressed, onToggle, subject, className }: RevealButtonProps) {
  return (
    <button type="button" className={className} aria-pressed={pressed} onClick={onToggle}>
      Mostrar
      {subject && (
        <>
          {" "}
          <span className={styles.subject}>{subject}</span>
        </>
      )}
    </button>
  );
}
