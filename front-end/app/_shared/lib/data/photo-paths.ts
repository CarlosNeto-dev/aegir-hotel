/* O endereço de uma foto de public/photos, pelo nome do arquivo. */
export function photoSrc(photo: string): string {
  return `/photos/${photo}.webp`;
}

/* O endereço da miniatura de 640 px da mesma foto, em public/photos/thumbs. */
export function thumbSrc(photo: string): string {
  return `/photos/thumbs/${photo}.webp`;
}

/*
 * A miniatura de uma foto que já chega como endereço (a foto da API, as da
 * página da suíte). Toda foto de public/photos tem a sua em thumbs/; um
 * endereço de fora fica como veio.
 */
export function photoThumb(src: string): string {
  const name = /^\/photos\/([\w-]+)\.webp$/.exec(src)?.[1];
  return name ? thumbSrc(name) : src;
}

/*
 * As fotos que têm uma versão de 3840 px em public/photos-hd, com a largura
 * real da versão comum (quase todas 1536 px). O srcset precisa da largura
 * certa de cada uma para o navegador escolher bem.
 */
const HD_WIDTH = 3840;
const HD_PHOTOS: Readonly<Record<string, number>> = {
  "beach-pavilion": 1536,
  "beach-pavilion-interior": 1536,
  "residence-aegir": 1536,
  "residence-living": 1536,
  "suite-bathroom": 1536,
  "suite-cliff": 1536,
  "suite-cliff-pool": 1536,
  "suite-cliff-pool-interior": 1200,
  "villa-cove": 1536,
  "villa-family": 1536,
  "villa-family-bedroom": 1536,
  "villa-living": 1536,
};

/*
 * O srcset de uma foto grande: a versão comum e a HD, cada uma com a sua
 * largura. O navegador escolhe pela largura da tela vezes a densidade de
 * pixels. Sem versão HD, não há o que escolher (undefined).
 */
export function photoSrcSet(src: string): string | undefined {
  const name = /^\/photos\/([\w-]+)\.webp$/.exec(src)?.[1];
  const width = name ? HD_PHOTOS[name] : undefined;
  if (!name || !width) return undefined;
  return `${src} ${width}w, /photos-hd/${name}.webp ${HD_WIDTH}w`;
}
