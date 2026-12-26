export type CountryMaterials<Material> = {
  hovered: Material;
  notHovered: Material;
  notHoveredVisited: Material;
  notHoveredWished: Material;
  selected: Material;
};

export type CountryMaterialState = {
  selectedAdm0A3: string | undefined;
  hoveredAdm0A3: string | null;
  visitedCountries: Set<string>;
  wishedCountries: Set<string>;
  enableCountryInteraction: boolean;
};

// Which of the shared materials a country mesh shows. The selected country
// stays selected while hovered; hover only shows when interaction is enabled.
export function pickCountryMaterial<Material>(
  adm0A3: string,
  materials: CountryMaterials<Material>,
  state: CountryMaterialState,
): Material {
  const isSelected = state.selectedAdm0A3 === adm0A3;
  if (
    state.enableCountryInteraction &&
    state.hoveredAdm0A3 === adm0A3 &&
    !isSelected
  ) {
    return materials.hovered;
  }
  if (isSelected) return materials.selected;
  if (state.visitedCountries.has(adm0A3)) return materials.notHoveredVisited;
  if (state.wishedCountries.has(adm0A3)) return materials.notHoveredWished;
  return materials.notHovered;
}
