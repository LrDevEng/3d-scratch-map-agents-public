/**
 * @jest-environment node
 */
import { expect, test } from '@jest/globals';
import { Mesh, MeshBasicMaterial } from 'three';
import {
  type CountryMaterialState,
  pickCountryMaterial,
} from '../countryMaterial';

function createMaterials() {
  return {
    hovered: new MeshBasicMaterial({ color: '#00ff00' }),
    notHovered: new MeshBasicMaterial({ color: '#f0d897' }),
    notHoveredVisited: new MeshBasicMaterial({ color: '#f0d897' }),
    notHoveredWished: new MeshBasicMaterial({ color: '#a855f7' }),
    selected: new MeshBasicMaterial({ color: '#ff0000' }),
  };
}

const idle: CountryMaterialState = {
  selectedAdm0A3: undefined,
  hoveredAdm0A3: null,
  visitedCountries: new Set(['FRA', 'ITA']),
  wishedCountries: new Set(['JPN', 'ITA']),
  enableCountryInteraction: true,
};

test('Unit: pickCountryMaterial, Testsuit: resting, hovered and selected states', () => {
  const materials = createMaterials();

  expect(pickCountryMaterial('CAN', materials, idle)).toBe(
    materials.notHovered,
  );
  expect(pickCountryMaterial('FRA', materials, idle)).toBe(
    materials.notHoveredVisited,
  );
  expect(pickCountryMaterial('JPN', materials, idle)).toBe(
    materials.notHoveredWished,
  );
  // A visited country is shown as visited, even if the wish still exists
  expect(pickCountryMaterial('ITA', materials, idle)).toBe(
    materials.notHoveredVisited,
  );
  expect(
    pickCountryMaterial('JPN', materials, { ...idle, hoveredAdm0A3: 'JPN' }),
  ).toBe(materials.hovered);
  expect(
    pickCountryMaterial('CAN', materials, { ...idle, hoveredAdm0A3: 'CAN' }),
  ).toBe(materials.hovered);
  expect(
    pickCountryMaterial('FRA', materials, { ...idle, hoveredAdm0A3: 'FRA' }),
  ).toBe(materials.hovered);
  // Hovering another country does not affect this one
  expect(
    pickCountryMaterial('CAN', materials, { ...idle, hoveredAdm0A3: 'FRA' }),
  ).toBe(materials.notHovered);
  // Selected stays selected, also while hovered
  expect(
    pickCountryMaterial('CAN', materials, { ...idle, selectedAdm0A3: 'CAN' }),
  ).toBe(materials.selected);
  expect(
    pickCountryMaterial('CAN', materials, {
      ...idle,
      selectedAdm0A3: 'CAN',
      hoveredAdm0A3: 'CAN',
    }),
  ).toBe(materials.selected);
  // No hover highlight when interaction is disabled (landing page)
  expect(
    pickCountryMaterial('CAN', materials, {
      ...idle,
      hoveredAdm0A3: 'CAN',
      enableCountryInteraction: false,
    }),
  ).toBe(materials.notHovered);
});

test('Unit: pickCountryMaterial, Testsuit: hover then select keeps other countries unchanged', () => {
  // Regression: hovering countries and then selecting one turned every
  // previously hovered country red. Materials are now only assigned by
  // reference, so the shared materials must never change.
  const materials = createMaterials();
  const meshes = new Map(
    ['CAN', 'USA', 'MEX', 'FRA'].map((adm0A3) => [adm0A3, new Mesh()]),
  );
  let state = { ...idle };
  const apply = () => {
    for (const [adm0A3, mesh] of meshes) {
      mesh.material = pickCountryMaterial(adm0A3, materials, state);
    }
  };

  apply();
  for (const adm0A3 of ['CAN', 'USA', 'FRA']) {
    state = { ...state, hoveredAdm0A3: adm0A3 };
    apply();
    state = { ...state, hoveredAdm0A3: null };
    apply();
  }
  state = { ...state, selectedAdm0A3: 'CAN' };
  apply();

  expect(meshes.get('CAN')!.material).toBe(materials.selected);
  expect(meshes.get('USA')!.material).toBe(materials.notHovered);
  expect(meshes.get('MEX')!.material).toBe(materials.notHovered);
  expect(meshes.get('FRA')!.material).toBe(materials.notHoveredVisited);
  expect(materials.notHovered.color.getHexString()).toBe('f0d897');
  expect(materials.notHoveredVisited.color.getHexString()).toBe('f0d897');
  expect(materials.selected.color.getHexString()).toBe('ff0000');
  expect(materials.hovered.color.getHexString()).toBe('00ff00');

  // Deselecting returns the country to its resting material
  state = { ...state, selectedAdm0A3: undefined };
  apply();
  expect(meshes.get('CAN')!.material).toBe(materials.notHovered);
});
