import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useRef } from 'react';
import { BackSide, Color, type InstancedMesh, Matrix4 } from 'three';
import { globeColors } from '../../util/globeColors';
import { getGlobePosition, type PhotoPin } from '../../util/photoPins';

type Props = {
  pins: PhotoPin[];
  selectedKey: string | undefined;
  onSelect: (key: string) => void;
  globeRadius: number;
};

// Size of a pin relative to its distance to the camera, so pins neither cover
// a country when zoomed in nor disappear when zoomed out
const relativeSize = 0.011;
// Easier to hit with a finger than the visible pin
const hitAreaScale = 3;
// Movement in pixels up to which a click is not a drag
const maxClickMovement = 10;

const pinColor = new Color(globeColors.photo);
const selectedPinColor = new Color(globeColors.selectedPhoto);

// All pins are drawn with one draw call for the pins and one for their outlines
export default function PhotoPins({
  pins,
  selectedKey,
  onSelect,
  globeRadius,
}: Props) {
  const refPins = useRef<InstancedMesh>(null);
  const refOutlines = useRef<InstancedMesh>(null);
  const refHitAreas = useRef<InstancedMesh>(null);
  const currentSize = useRef(0);

  // Place the pins again when they change
  useLayoutEffect(() => {
    currentSize.current = 0;
  }, [pins, globeRadius]);

  useFrame(({ camera }) => {
    const size = (camera.position.length() - globeRadius) * relativeSize;
    // Ignore changes that are not visible
    if (Math.abs(size - currentSize.current) < size * 0.02) return;
    currentSize.current = size;

    const matrix = new Matrix4();
    for (const mesh of [
      refPins.current,
      refOutlines.current,
      refHitAreas.current,
    ]) {
      if (!mesh) continue;
      pins.forEach(({ longitude, latitude }, index) => {
        matrix
          .makeScale(size, size, size)
          .setPosition(
            ...getGlobePosition(longitude, latitude, globeRadius + size),
          );
        mesh.setMatrixAt(index, matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      // Used to find the pin under the pointer
      mesh.computeBoundingSphere();
    }
  });

  useLayoutEffect(() => {
    const mesh = refPins.current;
    if (!mesh) return;
    pins.forEach(({ key }, index) => {
      mesh.setColorAt(index, key === selectedKey ? selectedPinColor : pinColor);
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [pins, selectedKey]);

  return (
    // The number of instances is fixed when the meshes are created
    <group key={`photo-pins-${pins.length}`}>
      <instancedMesh ref={refPins} args={[undefined, undefined, pins.length]}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshBasicMaterial />
      </instancedMesh>
      <instancedMesh
        ref={refOutlines}
        args={[undefined, undefined, pins.length]}
      >
        <sphereGeometry args={[1.4, 16, 12]} />
        <meshBasicMaterial color="#000000" side={BackSide} />
      </instancedMesh>
      <instancedMesh
        ref={refHitAreas}
        args={[undefined, undefined, pins.length]}
        visible={false}
        onClick={(event) => {
          // Do not select the country below the pin
          event.stopPropagation();
          const pin = pins[event.instanceId ?? -1];
          if (pin && event.delta <= maxClickMovement) onSelect(pin.key);
        }}
        onDoubleClick={(event) => event.stopPropagation()}
      >
        <sphereGeometry args={[hitAreaScale, 8, 6]} />
        <meshBasicMaterial />
      </instancedMesh>
    </group>
  );
}
