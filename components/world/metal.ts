import type { MeshPhysicalMaterialParameters } from "three";

/**
 * The one material everything solid is made of. A metal shows its colour only
 * through what it reflects, so this is far lighter than the gunmetal it ends up
 * looking like.
 */
export const metal: MeshPhysicalMaterialParameters = {
  color: "#7F879F",
  metalness: 0.96,
  roughness: 0.27,
  clearcoat: 0.35,
  clearcoatRoughness: 0.18,
  iridescence: 0.25,
  iridescenceIOR: 1.5,
  envMapIntensity: 1.1,
};
