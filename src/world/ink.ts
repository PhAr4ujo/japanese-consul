import { BlendFunction, Effect, EffectAttribute } from 'postprocessing'
import { Uniform } from 'three'
import { shared } from './material'

/** Sumi outline: an indigo line where one thing stands in front of another, like the key block of a woodblock print. */
export class Ink extends Effect {
  constructor() {
    super('Ink', /* glsl */ `
      uniform float uNight, uWidth;
      float far(const in vec2 p){ return min(-getViewZ(readDepth(p)), 90.); }
      void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
        outputColor = inputColor;
        if (depth > .9999) return;
        float z = -getViewZ(depth); vec2 t = texelSize * uWidth;
        float gap = max(max(far(uv + vec2(t.x, 0.)), far(uv - vec2(t.x, 0.))), max(far(uv + vec2(0., t.y)), far(uv - vec2(0., t.y)))) - z;
        // Faint inside a tree or a facade, strong against the sky.
        float line = smoothstep(.22, .7, gap) * .45 + smoothstep(1.2, 5., gap) * .35;
        outputColor.rgb = mix(inputColor.rgb, inputColor.rgb * vec3(.1, .13, .24) + vec3(.004, .009, .03), line * mix(1., .55, uNight));
      }`, {
      blendFunction: BlendFunction.NORMAL, attributes: EffectAttribute.DEPTH,
      uniforms: new Map<string, Uniform>([['uNight', shared.uNight as Uniform], ['uWidth', new Uniform(1)]]),
    })
  }
  update(_: unknown, target: { height: number }) { this.uniforms.get('uWidth')!.value = Math.max(1, target.height / 900) }
}
