export function makeScene(
  canvas: HTMLCanvasElement,
  images: Record<string, HTMLImageElement>,
  matrix: Pick<typeof import('../src/lib/crato'), 'cratoFrame'>
): (seconds: number) => void
