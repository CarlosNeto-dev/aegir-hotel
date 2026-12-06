import { describe, expect, it } from "vitest";
import { photoLayers, type PhotoLayer, type PhotoLayersState } from "./photo-layers";

function layer(id: number, src: string, fresh = true): PhotoLayer {
  return { id, src, shard: `shard-${id}`, fresh };
}

const STILL: PhotoLayersState = { layers: [layer(0, "a.webp", false)], pending: null };

describe("photoLayers", () => {
  it("uma foto decodificada entra por cima da que está parada", () => {
    const next = photoLayers(STILL, { type: "decoded", layer: layer(1, "b.webp") });

    expect(next.layers.map((item) => item.src)).toEqual(["a.webp", "b.webp"]);
    expect(next.pending).toBeNull();
  });

  it("no meio de uma troca, a foto seguinte só fica guardada (e a última vence)", () => {
    const swapping = photoLayers(STILL, { type: "decoded", layer: layer(1, "b.webp") });
    const once = photoLayers(swapping, { type: "decoded", layer: layer(2, "c.webp") });
    const twice = photoLayers(once, { type: "decoded", layer: layer(3, "d.webp") });

    expect(twice.layers).toHaveLength(2);
    expect(twice.pending?.src).toBe("d.webp");
  });

  it("voltar para a foto que já está entrando apaga o destino guardado", () => {
    const swapping = photoLayers(STILL, { type: "decoded", layer: layer(1, "b.webp") });
    const queued = photoLayers(swapping, { type: "decoded", layer: layer(2, "c.webp") });
    const back = photoLayers(queued, { type: "decoded", layer: layer(3, "b.webp") });

    expect(back.pending).toBeNull();
    expect(back.layers).toBe(queued.layers);
  });

  it("quando a nova assenta, as de baixo saem e o destino guardado entra", () => {
    const swapping = photoLayers(STILL, { type: "decoded", layer: layer(1, "b.webp") });
    const queued = photoLayers(swapping, { type: "decoded", layer: layer(2, "c.webp") });
    const settled = photoLayers(queued, { type: "settled", id: 1 });

    expect(settled.layers).toEqual([layer(1, "b.webp", false), layer(2, "c.webp")]);
    expect(settled.pending).toBeNull();
  });

  it("um aviso de uma camada que já saiu não muda nada", () => {
    expect(photoLayers(STILL, { type: "settled", id: 9 })).toBe(STILL);
  });
});
