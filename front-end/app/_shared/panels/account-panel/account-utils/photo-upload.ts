/* Os formatos que a foto enviada pode ter, e o limite antes de reduzir. */
export const UPLOAD_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const UPLOAD_MAX_BYTES = 5 * 1024 * 1024;

/* Os lados máximos depois de reduzir: a foto de perfil é pequena, a capa é larga. */
export const AVATAR_SIDE = 320;
export const COVER_SIDE = 960;

export const UPLOAD_HINT = "JPG, PNG ou WebP, até 5 MB";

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
 * Reduz a foto no próprio navegador e devolve uma data URL em WebP. Uma foto
 * de celular (4000 px, 5 MB) vira algumas dezenas de KB, o que cabe no
 * armazenamento do navegador.
 */
export async function shrinkPhoto(file: File, side: number): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const size = fitSize(bitmap.width, bitmap.height, side);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Sem canvas 2D para reduzir a foto.");
  context.drawImage(bitmap, 0, 0, size.width, size.height);
  bitmap.close();

  // O Safari não grava WebP pelo canvas e devolve PNG, pesado demais: lá vai JPEG.
  const webp = canvas.toDataURL("image/webp", 0.86);
  return webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", 0.86);
}
