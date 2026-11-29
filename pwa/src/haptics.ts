/**
 * One short tick from the phone when something is saved or taken away (Apple, "Designing Audio-Haptic
 * Experiences": causal, in step with what is seen, and only for moments that matter). Only where the
 * browser can (Android Chrome); elsewhere nothing, quietly.
 */
export function tick(){try{navigator.vibrate?.(10)}catch{}}
