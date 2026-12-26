'use client';

import type { CameraControls as CameraControlsImpl } from '@react-three/drei';
import { Bvh, CameraControls, Line, Text, useTexture } from '@react-three/drei';
import { type ThreeEvent, useFrame, useStore } from '@react-three/fiber';
import type { FeatureCollection } from 'geojson';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Mesh, MeshBasicMaterial } from 'three';
import { pickCountryMaterial } from '../../util/countryMaterial';
import {
  defaultCameraDistance,
  getGlobeCameraDistance,
} from '../../util/globeCamera';
import {
  buildGlobeGeometry,
  disposeGlobeGeometry,
} from '../../util/globeGeometry';
import { globeColors } from '../../util/globeColors';
import type { PhotoPin } from '../../util/photoPins';
import { useCameraZoom } from '../stores/useControls';
import PhotoPins from './PhotoPins';

export type Props = {
  countryData: FeatureCollection;
  visitedCountries?: Set<string>;
  wishedCountries?: Set<string>;
  showCoordinateSystem?: boolean;
  axisStart?: number;
  axisEnd?: number;
  axisColorX?: string;
  axisColorY?: string;
  axisColorZ?: string;
  sphereRadius?: number;
  sphereResolution?: number;
  borderLineRadius?: number;
  borderLineColor?: string;
  countryPolygonRadiusMin?: number;
  countryPolygonRadiusMax?: number;
  countryPolygonOpacity?: number;
  countryPolygonOpacityVisited?: number;
  countryPolygonColor?: string;
  countryHoveredColor?: string;
  countryElevatedColor?: string;
  countryWishedColor?: string;
  orbitControlsMaxDist?: number;
  orbitControlsMinDist?: number;
  orbitControlsEnableZoom?: boolean;
  orbitControlsEnableRotate?: boolean;
  texture?: string;
  renderCountryPolygons?: boolean;
  renderCountryBorders?: boolean;
  rotateSelf?: boolean;
  showCountryText?: boolean;
  enableCountryInteraction?: boolean;
  tappedCountryAdm0A3?: string;
  onCountryTap?: (country: TappedCountry | undefined) => void;
  photoPins?: PhotoPin[];
  selectedPhotoPinKey?: string;
  onPhotoPinSelect?: (key: string | undefined) => void;
  onMounted?: () => void;
};

export type TappedCountry = { adm0A3: string; countryName: string };

// Movement in pixels up to which a touch counts as a tap and not as a drag
const maxTapMovement = 10;

const noCountries = new Set<string>();

export default function Earth({
  countryData,
  visitedCountries = noCountries,
  wishedCountries = noCountries,
  showCoordinateSystem = false,
  axisStart = 0,
  axisEnd = 4,
  axisColorX = 'red',
  axisColorY = 'blue',
  axisColorZ = 'green',
  sphereRadius = 2,
  sphereResolution = 128,
  borderLineRadius = 2.025,
  borderLineColor = 'black',
  countryPolygonRadiusMin = 2,
  countryPolygonRadiusMax = 2.02,
  countryPolygonOpacity = 0.75,
  countryPolygonOpacityVisited = 0.01,
  countryPolygonColor = globeColors.notVisited,
  countryHoveredColor = '#00ff00',
  countryElevatedColor = '#ff0000',
  countryWishedColor = globeColors.wished,
  orbitControlsMaxDist = 20,
  orbitControlsMinDist = 2.5,
  orbitControlsEnableZoom = false,
  orbitControlsEnableRotate = false,
  texture = '/textures/texture_earth_map_4k.webp',
  renderCountryPolygons = true,
  renderCountryBorders = true,
  rotateSelf = true,
  showCountryText = false,
  enableCountryInteraction = false,
  tappedCountryAdm0A3,
  onCountryTap,
  photoPins,
  selectedPhotoPinKey,
  onPhotoPinSelect,
  onMounted = () => {
    console.log('Earth mounted.');
  },
}: Props) {
  // Router
  const router = useRouter();

  // References
  const refGlobe = useRef<Mesh>(null);
  const refText = useRef<Mesh>();
  const refControls = useRef<CameraControlsImpl | null>(null);

  // Url state
  const params = useParams();
  const paramsCountry = params?.country || '';
  const selectedCountryAdm0A3 = Array.isArray(paramsCountry)
    ? paramsCountry[0]?.toUpperCase()
    : paramsCountry.toUpperCase();
  const paramsUserId = params?.userId;
  const userId = Array.isArray(paramsUserId) ? paramsUserId[0] : paramsUserId;

  const updateUrl = (newCountryAdm0A3: string) => {
    if (newCountryAdm0A3.length === 3) {
      router.push(`/my-globe/${userId}/${newCountryAdm0A3.toLowerCase()}`);
    } else {
      router.push(`/my-globe/${userId}`);
    }
  };

  // Texture
  const earthTexture = useTexture(texture);

  // Country materials, created once and shared by all countries
  const materials = useMemo(
    () => ({
      hovered: new MeshBasicMaterial({
        color: countryHoveredColor,
        transparent: true,
        opacity: countryPolygonOpacity,
      }),
      notHovered: new MeshBasicMaterial({
        color: countryPolygonColor,
        transparent: true,
        opacity: countryPolygonOpacity,
      }),
      notHoveredVisited: new MeshBasicMaterial({
        color: countryPolygonColor,
        transparent: true,
        opacity: countryPolygonOpacityVisited,
      }),
      notHoveredWished: new MeshBasicMaterial({
        color: countryWishedColor,
        transparent: true,
        opacity: countryPolygonOpacity,
      }),
      selected: new MeshBasicMaterial({
        color: countryElevatedColor,
        transparent: true,
        opacity: countryPolygonOpacity,
      }),
    }),
    [
      countryHoveredColor,
      countryPolygonColor,
      countryElevatedColor,
      countryWishedColor,
      countryPolygonOpacity,
      countryPolygonOpacityVisited,
    ],
  );

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((material) => material.dispose());
    };
  }, [materials]);

  // Process country data once: one polygon geometry per country and all
  // country borders merged into a single geometry (one draw call)
  const { countries, borders } = useMemo(
    () =>
      buildGlobeGeometry(countryData, {
        polygonRadiusMin: countryPolygonRadiusMin,
        polygonRadiusMax: countryPolygonRadiusMax,
        borderLineRadius,
      }),
    [
      countryData,
      borderLineRadius,
      countryPolygonRadiusMin,
      countryPolygonRadiusMax,
    ],
  );

  // Free GPU memory when the geometries are replaced or the globe unmounts
  useEffect(() => {
    return () => disposeGlobeGeometry({ countries, borders });
  }, [countries, borders]);

  // Render loop
  useFrame((state, delta) => {
    if (refGlobe.current && rotateSelf) {
      refGlobe.current.rotation.y += delta * 0.02;
    }
    if (refText.current) {
      refText.current.lookAt(state.camera.position);
    }
    // Read the zoom slider without subscribing, so moving it does not
    // re-render the globe
    const { injectSlider, zoomSlider, updateSlider } = useCameraZoom.getState();
    if (refControls.current && injectSlider) {
      // https://drei.docs.pmnd.rs/controls/camera-controls
      // https://yomotsu.github.io/camera-controls/examples/basic.html
      // https://github.com/yomotsu/camera-controls
      refControls.current
        .dollyTo(zoomSlider, false)
        .catch((error) => console.log(error));
      updateSlider(refControls.current.distance);
    }
  });

  // Update the zoom slider when the camera comes to rest
  useEffect(() => {
    const controls = refControls.current;
    if (!controls) return;
    const onRest = () => {
      const { zoomSlider, updateSlider } = useCameraZoom.getState();
      if (controls.distance !== zoomSlider) {
        updateSlider(controls.distance);
      }
    };
    controls.addEventListener('rest', onRest);
    return () => {
      controls.removeEventListener('rest', onRest);
    };
  }, []);

  // Keep the whole globe visible on narrow canvases, until the user zooms
  const store = useStore();
  useEffect(() => {
    if (!orbitControlsEnableZoom) return;
    let fittedDistance = defaultCameraDistance;
    const fitGlobe = () => {
      const controls = refControls.current;
      const { width, height } = store.getState().size;
      if (!controls || Math.abs(controls.distance - fittedDistance) > 0.01) {
        return;
      }
      fittedDistance = getGlobeCameraDistance(width / height);
      if (controls.distance !== fittedDistance) {
        controls
          .dollyTo(fittedDistance, false)
          .catch((error) => console.log(error));
        useCameraZoom.getState().updateSlider(fittedDistance);
      }
    };
    fitGlobe();
    return store.subscribe((state, previousState) => {
      if (state.size !== previousState.size) fitGlobe();
    });
  }, [store, orbitControlsEnableZoom]);

  // On mounted event
  useEffect(() => {
    onMounted();
    if (refGlobe.current) refGlobe.current.visible = true;
  }, [onMounted]);

  function updateText(text: string) {
    if (refText.current) {
      // @ts-expect-error
      refText.current.text = text;
    }
  }

  // Country materials are always assigned by reference, never through the
  // `material` prop: when that prop changes, react-three-fiber copies the new
  // material into the mesh's current one, and since the materials are shared,
  // that would recolour every country using it.
  const countryMeshes = useRef(new Map<string, Mesh>());
  const hoveredCountry = useRef<string | null>(null);

  // Touch screens have neither hover nor a reliable double click: the first
  // tap on a country highlights it, a second tap opens it
  const pointerType = useRef('mouse');
  const rememberPointerType = (event: ThreeEvent<PointerEvent>) => {
    pointerType.current = event.pointerType;
  };

  function handleTap(
    event: ThreeEvent<MouseEvent>,
    country: TappedCountry | undefined,
  ) {
    // Stop here, so countries on the far side of the globe are not tapped
    event.stopPropagation();
    if (!enableCountryInteraction || event.delta > maxTapMovement) return;
    onPhotoPinSelect?.(undefined);
    if (pointerType.current !== 'touch') return;
    if (country && country.adm0A3 === tappedCountryAdm0A3) {
      onCountryTap?.(undefined);
      updateUrl(country.adm0A3);
    } else {
      onCountryTap?.(country);
    }
  }

  function applyCountryMaterial(adm0A3: string) {
    const mesh = countryMeshes.current.get(adm0A3);
    if (mesh) {
      mesh.material = pickCountryMaterial(adm0A3, materials, {
        selectedAdm0A3: selectedCountryAdm0A3,
        hoveredAdm0A3: hoveredCountry.current ?? tappedCountryAdm0A3 ?? null,
        visitedCountries,
        wishedCountries,
        enableCountryInteraction,
      });
    }
  }

  // Update all countries when the selection, visits or materials change
  useLayoutEffect(() => {
    for (const [adm0A3, mesh] of countryMeshes.current) {
      mesh.material = pickCountryMaterial(adm0A3, materials, {
        selectedAdm0A3: selectedCountryAdm0A3,
        hoveredAdm0A3: hoveredCountry.current ?? tappedCountryAdm0A3 ?? null,
        visitedCountries,
        wishedCountries,
        enableCountryInteraction,
      });
    }
  }, [
    selectedCountryAdm0A3,
    tappedCountryAdm0A3,
    visitedCountries,
    wishedCountries,
    enableCountryInteraction,
    materials,
    countries,
  ]);

  return (
    <mesh position={[0, 0, 0]} ref={refGlobe} visible={false}>
      {/* Text 2D */}
      {showCountryText && (
        <Text
          ref={refText}
          position={[0, 2.5, 0]}
          fontSize={0.5}
          font="/fonts/quicksand-semi-bold.woff"
        >
          {' '}
        </Text>
      )}

      {showCoordinateSystem && (
        <mesh>
          <Line
            points={[
              [axisStart, 0, 0],
              [axisEnd, 0, 0],
            ]}
            segments
            color={axisColorX}
          />
          <Line
            points={[
              [0, axisStart, 0],
              [0, axisEnd, 0],
            ]}
            segments
            color={axisColorY}
          />
          <Line
            points={[
              [0, 0, axisStart],
              [0, 0, axisEnd],
            ]}
            segments
            color={axisColorZ}
          />
        </mesh>
      )}

      {/* Globe sphere */}
      <Bvh firstHitOnly>
        <mesh
          rotation={[0, -Math.PI / 2, 0]}
          onPointerDown={rememberPointerType}
          onClick={(event) => handleTap(event, undefined)}
          onDoubleClick={(event) => {
            event.stopPropagation();
          }}
          onPointerMissed={() => {
            if (enableCountryInteraction) {
              onCountryTap?.(undefined);
              onPhotoPinSelect?.(undefined);
              if (selectedCountryAdm0A3) updateUrl('');
            }
          }}
          onPointerEnter={(event) => {
            event.stopPropagation();
          }}
        >
          <sphereGeometry
            args={[sphereRadius, sphereResolution, sphereResolution]}
          />
          <meshStandardMaterial map={earthTexture} />
        </mesh>
      </Bvh>

      {/* Country polygons */}
      {renderCountryPolygons &&
        countries.map((country) => (
          <mesh
            key={`country-${country.adm0A3}`}
            name={country.adm0A3}
            geometry={country.polygon}
            ref={(mesh) => {
              if (mesh) {
                countryMeshes.current.set(country.adm0A3, mesh);
                applyCountryMaterial(country.adm0A3);
              } else {
                countryMeshes.current.delete(country.adm0A3);
              }
            }}
            onPointerDown={rememberPointerType}
            onClick={(event) =>
              handleTap(event, {
                adm0A3: country.adm0A3,
                countryName: country.countryName,
              })
            }
            onDoubleClick={(event) => {
              event.stopPropagation();
              if (enableCountryInteraction && pointerType.current !== 'touch') {
                updateUrl(country.adm0A3);
              }
            }}
            onPointerEnter={(event) => {
              event.stopPropagation();
              if (event.pointerType === 'touch') return;
              hoveredCountry.current = country.adm0A3;
              applyCountryMaterial(country.adm0A3);

              // Text 2D
              updateText(country.countryName);
            }}
            onPointerLeave={(event) => {
              event.stopPropagation();
              if (hoveredCountry.current === country.adm0A3) {
                hoveredCountry.current = null;
              }
              applyCountryMaterial(country.adm0A3);

              // Text 2D
              updateText('');
            }}
          />
        ))}

      {/* Country borders, one geometry for all countries */}
      {renderCountryBorders && borders && (
        <lineSegments geometry={borders}>
          <lineBasicMaterial color={borderLineColor} />
        </lineSegments>
      )}

      {/* Locations of photos */}
      {photoPins && photoPins.length > 0 && onPhotoPinSelect && (
        <PhotoPins
          pins={photoPins}
          selectedKey={selectedPhotoPinKey}
          onSelect={onPhotoPinSelect}
          globeRadius={borderLineRadius}
        />
      )}

      <CameraControls
        ref={refControls}
        enabled={orbitControlsEnableRotate && orbitControlsEnableZoom}
        dollySpeed={0.2}
        truckSpeed={0}
        polarRotateSpeed={1.25}
        azimuthRotateSpeed={1.25}
        maxPolarAngle={Math.PI * 0.9}
        minPolarAngle={Math.PI * 0.1}
        minDistance={orbitControlsMinDist}
        maxDistance={orbitControlsMaxDist}
      />
    </mesh>
  );
}
