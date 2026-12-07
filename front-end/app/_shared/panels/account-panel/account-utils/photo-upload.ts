/*
 * Depois de reduzir: o lado maior e o peso que a API aceita (ADR 0023 do
 * back-end).
 */
export type UploadLimit = { side: number; maxBytes: number };

/* Grava o canvas num formato e qualidade; null quando o navegador não consegue. */
export type Encode = (type: string, quality: number) => Promise<Blob | null>;

/* Os formatos que a foto enviada pode ter, e o limite antes de reduzir. */
export const UPLOAD_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const UPLOAD_MAX_BYTES = 5 * 1024 * 1024;

/* A foto de perfil é pequena, a capa é larga. */
export const UPLOAD_LIMITS = {
  avatar: { side: 320, maxBytes: 100 * 1024 },
  cover: { side: 960, maxBytes: 300 * 1024 },
} as const satisfies Record<string, UploadLimit>;

export const UPLOAD_HINT = "JPG, PNG ou WebP, até 5 MB";

/* Do melhor para o mais leve: uma foto cheia de detalhe desce até caber. */
const QUALITIES = [0.86, 0.76, 0.64, 0.5];

/*
 * Checa o arquivo antes de ler: o tipo e o tamanho. Devolve a frase do erro,
 * dizendo o que fazer, ou null quando o arquivo serve.
 */
export function checkUpload(file: Pick<File, "type" | "size">): string | null {
  if (!(UPLOAD_TYPES as readonly string[]).includes(file.type)) {
    return "Use uma foto em JPG, PNG ou WebP.";
  }
  if (file.size > UPLOAD_MAX_BYTES) {
    return "A foto passa de 5 MB. Escolha uma menor.";
  }
  return null;
}

/*
 * O tamanho final sem deformar: o lado maior vira no máximo `side`, e uma
 * foto já pequena não é ampliada.
 */
export function fitSize(width: number, height: number, side: number): { width: number; height: number } {
  const scale = Math.min(1, side / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/*
 * Grava em WebP baixando a qualidade até caber em maxBytes. Se nem a mais
 * leve couber, devolve essa mesma: a API responde 413 e a tela explica.
 */
export async function encodeUnder(encode: Encode, maxBytes: number): Promise<Blob> {
  let last: Blob | null = null;

  for (const quality of QUALITIES) {
    const webp = await encode("image/webp", quality);
    // O Safari não grava WebP pelo canvas e devolve PNG, pesado demais: lá vai JPEG.
    const blob = webp?.type === "image/webp" ? webp : await encode("image/jpeg", quality);
    if (!blob) break;
    if (blob.size <= maxBytes) return blob;
    last = blob;
  }

  if (!last) throw new Error("O canvas não gravou a foto.");
  return last;
}

/*
 * Reduz a foto no próprio navegador e devolve os bytes em WebP. Uma foto de
 * celular (4000 px, 5 MB) vira algumas dezenas de KB antes de subir.
 */
export async function shrinkPhoto(file: File, limit: UploadLimit): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const size = fitSize(bitmap.width, bitmap.height, limit.side);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Sem canvas 2D para reduzir a foto.");
  context.drawImage(bitmap, 0, 0, size.width, size.height);
  bitmap.close();

  return encodeUnder(
    (type, quality) => new Promise((resolve) => canvas.toBlob(resolve, type, quality)),
    limit.maxBytes,
  );
}
