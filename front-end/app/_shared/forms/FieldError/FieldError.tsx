import type { ReactNode } from "react";

type FieldErrorProps = {
  /* O id que o aria-describedby do campo aponta. */
  id: string;
  className?: string;
  children: ReactNode;
};

/*
 * A frase de erro embaixo de um campo, a mesma nos formulários da conta e
 * em Dados da conta: role="alert" para ser dita quando aparece, e lida de
 * novo junto com o campo pelo aria-describedby (o erro antes da ajuda).
 */
export default function FieldError({ id, className, children }: FieldErrorProps) {
  return (
    <p id={id} className={className} role="alert">
      {children}
    </p>
  );
}
