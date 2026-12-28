"use client";

import { memo } from "react";
import { Bloom, EffectComposer, N8AO, Noise, ToneMapping, Vignette } from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode } from "postprocessing";

function Effects({ ao, grain }: { ao: boolean; grain: boolean }) {
  return (
    <EffectComposer multisampling={ao ? 4 : 0} enableNormalPass={false}>
      {ao ? <N8AO halfRes aoRadius={0.7} intensity={2.6} distanceFalloff={0.6} color="#04060F" /> : <></>}
      <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.25} intensity={0.85} radius={0.72} />
      <Vignette offset={0.28} darkness={0.62} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      {grain ? <Noise premultiply blendFunction={BlendFunction.ADD} opacity={0.15} /> : <></>}
    </EffectComposer>
  );
}

export default memo(Effects);
