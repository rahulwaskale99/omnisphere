export const stops = [0, 0.3, 0.6, 0.85, 1];
export const unitToLayer = (p: number) => {
  const j = stops.findIndex((n) => n >= p);
  return j <= 0 ? 0 : j - 1 + (p - stops[j - 1]) / (stops[j] - stops[j - 1]);
};
export function LayerPeelerDial({ value, change }: { value: number; change: (v: number) => void }) {
  return (
    <label>
      Growth section · {Math.round(value * 100)}%
      <input
        aria-label="Growth section"
        type="range"
        min={0}
        max={100}
        value={value * 100}
        onChange={(e) => change(+e.target.value / 100)}
      />
    </label>
  );
}
export const fiberLoad = `
 float strain=pow(abs(cos(uClock*1.85-local.x*.72)),3.);
 float tendon=smoothstep(.68,1.,abs(sin(8.*local.x+local.y*.5)));
 diffuseColor.rgb=mix(diffuseColor.rgb*vec3(1.+strain*.86,.72,.78),vec3(.88,.49,.38),.44*tendon);
`;
