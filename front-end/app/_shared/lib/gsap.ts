import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

/*
 * Um lugar só registra os plugins do GSAP, e todo componente importa daqui.
 * O registro só roda no navegador, porque o servidor também carrega este
 * arquivo. O ignoreMobileResize faz o ScrollTrigger não recalcular tudo
 * quando a barra de endereço do celular aparece ou some.
 */
if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
  ScrollTrigger.config({ ignoreMobileResize: true });
}

export { gsap, ScrollTrigger, useGSAP };
