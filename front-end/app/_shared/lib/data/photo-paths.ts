/* O endereço de uma foto de public/photos e o da sua miniatura de 640 px. */
export function photoSrc(photo: string) {
  return `/photos/${photo}.webp`;
}

export function thumbSrc(photo: string) {
  return `/photos/thumbs/${photo}.webp`;
}
