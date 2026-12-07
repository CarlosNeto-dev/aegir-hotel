import { PLACES } from "@/app/_shared/lib/data/places";
import { headerBottom } from "@/app/_shared/lib/header-bottom";
import { clamp, ease, lerp } from "@/app/_shared/lib/scroll-frame";

/*
 * A conta do fechamento: uma dupla hélice (o "DNA" do hotel) feita com os
 * 14 fragmentos. Duas fitas em onda, uma espelho da outra; os fragmentos se
 * alternam entre as fitas ao longo de um eixo. A rolagem gira a hélice.
 *
 * Profundidade sem transparência: a foto "da frente" fica um pouco maior e
 * por cima; nenhuma foto fica translúcida. A frase fica no alto e a hélice
 * ocupa o espaço que sobra até a borda de baixo, sem encostar em nada.
 *
 * Em tela deitada o eixo é horizontal; em tela em pé (celular, tablet), vertical.
 * Tudo em coordenadas da tela, porque os fragmentos ficam numa camada fixa
 * e depois pousam nas fotos do rodapé.
 *
 * O outro desenho (Ajustes > Rodapé > Concha): os mesmos 14 fragmentos numa
 * espiral de concha (náutilo), do centro para fora, cada um maior que o
 * anterior. A rolagem gira a concha.
 */

/* O ponto em que a cena está: os dois números que a timeline anima. */
export type ClosingState = {
  build: number; // 0 → 1: os fragmentos chegam e a hélice se monta
  twist: number; // radianos: quanto a hélice já girou
};

/*
 * As medidas da tela, tiradas só quando a cena mede de novo (e não a cada
 * quadro): o tamanho dos fragmentos, o eixo e a onda da hélice e o centro e o
 * raio da concha.
 */
export type ClosingFrame = {
  vertical: boolean;
  width: number;
  height: number;
  fragW: number;
  fragH: number;
  messageTop: number;
  axisStart: number;
  axisEnd: number;
  center: number; // centro no eixo cruzado (y no computador, x no celular)
  amplitude: number;
  wave: number; // radianos por pixel ao longo do eixo
  shellX: number; // centro da concha
  shellY: number;
  shellR: number; // raio da volta de fora (onde fica o último fragmento)
  shellStretch: number; // tela deitada: a concha se alarga um pouco para os lados
  shellMin: number; // largura do menor fragmento, no centro
};

/* A forma do fechamento, escolhida nos Ajustes. */
export type ClosingShape = "helix" | "shell";

/* Onde e como um fragmento aparece: centro, tamanho, giro, opacidade e camada. */
export type Pose = {
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
  opacity: number;
  z: number;
};

/* Um ponto em coordenadas da tela (px). */
type Point = { x: number; y: number };

/*
 * Os caminhos SVG das linhas finas. A concha usa só uma linha contínua (a
 * espiral), por isso deixa strandB vazio.
 */
type ClosingPaths = { strandA: string; strandB: string; rungs: string };

/* Abaixo desta largura a tela é compacta (celular): margens e fragmentos menores. */
export const COMPACT_WIDTH = 760;

/* Altura sobre largura de um fragmento (o mesmo 1 / 0.78 das fotos do rodapé). */
const FRAGMENT_RATIO = 0.78;

const COUNT = PLACES.length;

/* Quantos degraus (ou paredes, na concha) entre dois fragmentos vizinhos. */
const RUNGS_PER_GAP = 2;

/*
 * A concha: uma espiral logarítmica (a do náutilo), r = r0 · e^(b·θ). Os
 * fragmentos ficam a passos iguais de ângulo, então cada um é o anterior
 * ampliado: o primeiro no centro, o último na volta de fora, SHELL_GROWTH
 * vezes mais longe do centro. SHELL_STEP é o ângulo, em radianos, entre um
 * fragmento e o seguinte.
 */
const SHELL_STEP = 0.75;

const SHELL_GROWTH = 5;

const SHELL_SPAN = SHELL_STEP * (COUNT - 1);

const SHELL_B = Math.log(SHELL_GROWTH) / SHELL_SPAN;

/* Uma volta inteira multiplica o raio por isto: a parede da volta de dentro. */
const SHELL_TURN = Math.exp(SHELL_B * Math.PI * 2);

/* O tamanho do fragmento acompanha o raio (0,6 do raio cabe entre vizinhos). */
const SHELL_SIZE = 0.6;

/* Tela deitada: a concha se alarga para os lados (sobra largura); os fragmentos não esticam. */
const SHELL_WIDE_STRETCH = 1.55;

/* A concha gira mais devagar que a hélice (a mesma rolagem, meia volta a menos). */
const SHELL_SPIN = 0.45;

/* O fragmento de fora passa do raio pela metade da altura dele: a conta de quanto cabe. */
function shellReach(): number {
  return 1 + (SHELL_SIZE * FRAGMENT_RATIO) / 2;
}

/* A cena antes de a timeline andar: nada montado, nada girado. */
export function createClosingState(): ClosingState {
  return { build: 0, twist: 0 };
}

/*
 * Mede a tela para as duas formas de uma vez. A frase (de altura
 * messageHeight) fica logo abaixo do header, e a faixa entre ela e a borda de
 * baixo é onde a hélice ou a concha cabem.
 */
export function measureClosing(messageHeight: number): ClosingFrame {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const compact = width < COMPACT_WIDTH;
  /* Tela em pé (celular ou tablet na vertical): a hélice fica de pé também. */
  const vertical = compact || height > width * 1.1;
  const gutter = compact ? 14 : Math.max(28, width * 0.03);

  const messageTop = Math.max(headerBottom(), 0) + (compact ? 20 : 36);
  const bandTop = messageTop + messageHeight + (compact ? 28 : 40);
  const bandBottom = height - (compact ? 92 : 96);
  const band = Math.max(120, bandBottom - bandTop);

  if (vertical) {
    /* Em pé: eixo de cima para baixo, onda para os lados. */
    const fragW = clamp(band * 0.13, 40, compact ? 70 : 110);
    const fragH = fragW * FRAGMENT_RATIO;
    const axisStart = bandTop + fragH / 2;
    const axisEnd = bandTop + band - fragH / 2;
    return {
      vertical,
      width,
      height,
      fragW,
      fragH,
      messageTop,
      axisStart,
      axisEnd,
      center: width / 2,
      amplitude: Math.min(width / 2 - gutter - fragW / 2, Math.max(150, width * 0.28)),
      wave: (Math.PI * 2 * 1.4) / Math.max(1, axisEnd - axisStart),
      shellX: width / 2,
      shellY: bandTop + band / 2,
      shellR: Math.min(width / 2 - gutter, band / 2) / shellReach(),
      shellStretch: 1,
      shellMin: compact ? 36 : 56,
    };
  }

  /* Deitada: eixo da esquerda para a direita, onda para cima e para baixo. */
  const spacing = (width - gutter * 2) / COUNT;
  const fragW = clamp(Math.min(spacing * 1.3, (band * 0.42) / FRAGMENT_RATIO), 70, 180);
  const fragH = fragW * FRAGMENT_RATIO;
  const axisStart = gutter + fragW / 2;
  const axisEnd = width - gutter - fragW / 2;
  return {
    vertical,
    width,
    height,
    fragW,
    fragH,
    messageTop,
    axisStart,
    axisEnd,
    center: bandTop + band / 2,
    amplitude: Math.max(24, band / 2 - fragH / 2),
    wave: (Math.PI * 2 * 1.25) / Math.max(1, axisEnd - axisStart),
    shellX: width / 2,
    shellY: bandTop + band / 2,
    shellR: band / 2 / shellReach(),
    shellStretch: SHELL_WIDE_STRETCH,
    shellMin: 64,
  };
}

/* Converte (posição no eixo, deslocamento na onda) em coordenadas da tela. */
function toScreen(frame: ClosingFrame, along: number, across: number): Point {
  return frame.vertical
    ? { x: frame.center + across, y: along }
    : { x: along, y: frame.center + across };
}

/*
 * Onde a fita (+1 ou -1) passa num ponto do eixo, e o quanto está "na
 * frente": depth 1 é a frente, -1 é o fundo.
 */
function strandAt(
  frame: ClosingFrame,
  state: ClosingState,
  along: number,
  side: 1 | -1,
): { across: number; depth: number } {
  const angle = state.twist + frame.wave * (along - frame.axisStart);
  return {
    across: side * Math.sin(angle) * frame.amplitude,
    depth: side * Math.cos(angle),
  };
}

/* A posição no eixo do fragmento de ordem order: os 14 a passos iguais, de ponta a ponta. */
function alongOf(frame: ClosingFrame, order: number): number {
  return lerp(frame.axisStart, frame.axisEnd, order / (COUNT - 1));
}

/* Quanto da hélice já se montou num ponto do eixo (0 → 1), da ponta inicial à final. */
function builtAt(frame: ClosingFrame, state: ClosingState, along: number): number {
  const t = (along - frame.axisStart) / Math.max(1, frame.axisEnd - frame.axisStart);
  return ease(clamp(state.build * 1.6 - t * 0.6));
}

/*
 * A pose de um fragmento na hélice. Os pares vão numa fita e os ímpares na
 * outra; o da frente fica maior e por cima.
 */
export function helixPose(order: number, frame: ClosingFrame, state: ClosingState): Pose {
  const side: 1 | -1 = order % 2 === 0 ? 1 : -1;
  const along = alongOf(frame, order);
  const { across, depth } = strandAt(frame, state, along, side);
  const enter = builtAt(frame, state, along);

  /* Cada fita chega de um lado da tela: uma por baixo, a outra por cima. */
  const far = (frame.vertical ? frame.width : frame.height) * 0.75 * side;
  const point = toScreen(frame, along, lerp(far, across, enter));
  const scale = 0.8 + 0.2 * ((depth + 1) / 2);

  return {
    x: point.x,
    y: point.y,
    w: frame.fragW * scale,
    h: frame.fragH * scale,
    rot: lerp(side * 18, depth * side * 4, enter),
    opacity: clamp(enter * 3),
    z: 10 + Math.round((depth + 1) * 5),
  };
}

/*
 * As linhas finas da hélice: as duas fitas e os "degraus" entre elas.
 * Só a parte já montada é desenhada.
 */
export function helixPaths(frame: ClosingFrame, state: ClosingState): ClosingPaths {
  const length = frame.axisEnd - frame.axisStart;
  const line = (along: number) => {
    const a = toScreen(frame, along, strandAt(frame, state, along, 1).across);
    const b = toScreen(frame, along, strandAt(frame, state, along, -1).across);
    return { a, b };
  };

  const steps = 96;
  let strandA = "";
  let strandB = "";
  for (let i = 0; i <= steps; i += 1) {
    const along = frame.axisStart + (length * i) / steps;
    if (builtAt(frame, state, along) < 0.98) break;
    const { a, b } = line(along);
    const command = i === 0 ? "M" : "L";
    strandA += `${command}${a.x.toFixed(1)} ${a.y.toFixed(1)}`;
    strandB += `${command}${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  }

  let rungs = "";
  const rungCount = (COUNT - 1) * RUNGS_PER_GAP;
  for (let i = 0; i <= rungCount; i += 1) {
    const along = frame.axisStart + (length * i) / rungCount;
    if (builtAt(frame, state, along) < 0.98) break;
    const { a, b } = line(along);
    rungs += `M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  }

  return { strandA, strandB, rungs };
}

/* O raio da espiral num ângulo θ (0 = o primeiro fragmento, SHELL_SPAN = o último). */
function shellRadius(frame: ClosingFrame, theta: number): number {
  return (frame.shellR / SHELL_GROWTH) * Math.exp(SHELL_B * theta);
}

/* Um ponto da espiral na tela, já girado pela rolagem. */
function shellPoint(
  frame: ClosingFrame,
  state: ClosingState,
  theta: number,
  radius = shellRadius(frame, theta),
): Point {
  const angle = theta + state.twist * SHELL_SPIN;
  return {
    x: frame.shellX + Math.cos(angle) * radius * frame.shellStretch,
    y: frame.shellY + Math.sin(angle) * radius,
  };
}

/* Quanto da concha já se montou num ponto (0 → 1): do centro para fora. */
function shellBuiltAt(state: ClosingState, theta: number): number {
  return ease(clamp(state.build * 1.6 - (theta / SHELL_SPAN) * 0.6));
}

/*
 * A pose de um fragmento na concha. A camada cresce com a ordem: os de fora
 * (maiores) ficam por cima dos de dentro.
 */
export function shellPose(order: number, frame: ClosingFrame, state: ClosingState): Pose {
  const theta = order * SHELL_STEP;
  const radius = shellRadius(frame, theta);
  const enter = shellBuiltAt(state, theta);
  /* Cada fragmento chega de longe, na mesma direção em que vai ficar. */
  const far = Math.max(frame.width, frame.height) * 0.9;
  const point = shellPoint(frame, state, theta, lerp(far, radius, enter));
  const w = Math.max(frame.shellMin, radius * SHELL_SIZE);

  return {
    x: point.x,
    y: point.y,
    w,
    h: w * FRAGMENT_RATIO,
    rot: lerp(order % 2 === 0 ? 16 : -16, Math.sin(theta) * 4, enter),
    opacity: clamp(enter * 3),
    z: 10 + order,
  };
}

/*
 * As linhas finas da concha: a espiral que passa pelos fragmentos e as
 * paredes das câmaras, do ponto da espiral até a volta de dentro (no centro,
 * até perto do miolo). Só a parte já montada é desenhada.
 */
export function shellPaths(frame: ClosingFrame, state: ClosingState): ClosingPaths {
  const steps = 120;
  let spiral = "";
  for (let i = 0; i <= steps; i += 1) {
    const theta = (SHELL_SPAN * i) / steps;
    if (shellBuiltAt(state, theta) < 0.98) break;
    const p = shellPoint(frame, state, theta);
    spiral += `${i === 0 ? "M" : "L"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }

  let walls = "";
  const wallCount = (COUNT - 1) * RUNGS_PER_GAP;
  for (let i = 1; i <= wallCount; i += 1) {
    const theta = (SHELL_SPAN * i) / wallCount;
    if (shellBuiltAt(state, theta) < 0.98) break;
    const radius = shellRadius(frame, theta);
    const a = shellPoint(frame, state, theta, radius);
    const b = shellPoint(frame, state, theta, radius / SHELL_TURN);
    walls += `M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  }

  return { strandA: spiral, strandB: "", rungs: walls };
}

/* A pose de um fragmento na forma escolhida. */
export function closingPose(
  shape: ClosingShape,
  order: number,
  frame: ClosingFrame,
  state: ClosingState,
): Pose {
  return shape === "shell" ? shellPose(order, frame, state) : helixPose(order, frame, state);
}

/* As linhas finas na forma escolhida. */
export function closingPaths(
  shape: ClosingShape,
  frame: ClosingFrame,
  state: ClosingState,
): ClosingPaths {
  return shape === "shell" ? shellPaths(frame, state) : helixPaths(frame, state);
}

/* O alvo final: a foto do rodapé onde o fragmento pousa. */
export function slotPose(rect: DOMRect): Pose {
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
    w: rect.width,
    h: rect.height,
    rot: 0,
    opacity: 1,
    z: 30,
  };
}

/*
 * O meio do caminho entre duas poses (amount 0 → 1). A camada não tem meio
 * termo: passa para a do destino logo que o fragmento sai do lugar.
 */
export function blend(from: Pose, to: Pose, amount: number): Pose {
  return {
    x: lerp(from.x, to.x, amount),
    y: lerp(from.y, to.y, amount),
    w: lerp(from.w, to.w, amount),
    h: lerp(from.h, to.h, amount),
    rot: lerp(from.rot, to.rot, amount),
    opacity: lerp(from.opacity, to.opacity, amount),
    z: amount > 0.02 ? to.z : from.z,
  };
}

/*
 * Escreve a pose no elemento. Escondido (ou quase transparente), só troca a
 * visibility e não escreve o resto: um fragmento que já pousou fica só nisso.
 */
export function applyPose(element: HTMLElement, pose: Pose, visible: boolean): void {
  if (!visible || pose.opacity < 0.01) {
    element.style.visibility = "hidden";
    return;
  }

  element.style.visibility = "visible";
  element.style.width = `${pose.w.toFixed(1)}px`;
  element.style.height = `${pose.h.toFixed(1)}px`;
  element.style.transform = `translate3d(${(pose.x - pose.w / 2).toFixed(1)}px, ${(pose.y - pose.h / 2).toFixed(1)}px, 0) rotate(${pose.rot.toFixed(2)}deg)`;
  element.style.zIndex = String(pose.z);
  element.style.opacity = pose.opacity.toFixed(3);
}
