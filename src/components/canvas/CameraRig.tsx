import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { scrollChoreography } from '../../lib/scrollChoreography';
import { useLabStore } from '../../store/useLabStore';

interface CameraRigProps {
  isMobile: boolean;
}

const _currentLookAt = new THREE.Vector3(0, 0, 0);
const _targetLook = new THREE.Vector3();
const _basePos = new THREE.Vector3();
const _offset = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);
const _rightAxis = new THREE.Vector3();
const _yawQuat = new THREE.Quaternion();
const _pitchQuat = new THREE.Quaternion();
const _orbitPos = new THREE.Vector3();

// Expressive spatial arc-orbit parallax (±5.2° yaw, ±3.4° pitch)
const MAX_YAW_RAD = THREE.MathUtils.degToRad(5.2);
const MAX_PITCH_RAD = THREE.MathUtils.degToRad(3.4);

/**
 * Spatial CameraRig with Cinematic Phase 3 Hyper-Dolly Pullback:
 * - During intro `loading`/`shutter`, parks tightly inside the glowing jellyfish core (`z = 1.5, fov = 68`).
 * - Right when the shutter splits (`introPhase === 'dolly'`), smoothly sweeps back via expo-damped
 *   Hyper-Dolly Pullback to the Hero resting studio shot (`z = 5.4, fov = 44`)!
 */
export function CameraRig({ isMobile }: CameraRigProps) {
  const { camera } = useThree();

  const smoothMouseX = useRef(0);
  const smoothMouseY = useRef(0);
  const smoothHold = useRef(0);
  const prevIntroPhase = useRef(useLabStore.getState().introPhase);
  const dollyActive = useRef(true);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const { mouse, isHolding, prismVortexActive, introPhase } = useLabStore.getState();

    // Snap straight inside the glowing upper-right jellyfish core whenever Intro starts or replays!
    if (introPhase === 'loading' || introPhase === 'shutter') {
      dollyActive.current = true;
      const coreX = scrollChoreography.anchorX * (isMobile ? 0.35 : 0.76);
      const coreY = scrollChoreography.anchorY + 0.04;
      camera.position.set(coreX, coreY, 1.5);
      _currentLookAt.set(coreX, coreY, -0.4);
      camera.lookAt(_currentLookAt);
      if (camera instanceof THREE.PerspectiveCamera) {
        if (Math.abs(camera.fov - 68) > 0.05) {
          camera.fov = 68;
          camera.updateProjectionMatrix();
        }
      }
      prevIntroPhase.current = introPhase;
      return;
    }

    if (prevIntroPhase.current === 'loading' || prevIntroPhase.current === 'shutter') {
      dollyActive.current = introPhase === 'dolly';
    }
    prevIntroPhase.current = introPhase;

    if (introPhase === 'done' && Math.abs(camera.position.z - scrollChoreography.camZ) < 0.2) {
      dollyActive.current = false;
    }

    smoothMouseX.current = THREE.MathUtils.damp(smoothMouseX.current, mouse.x, 3.6, dt);
    smoothMouseY.current = THREE.MathUtils.damp(smoothMouseY.current, mouse.y, 3.6, dt);
    smoothHold.current = THREE.MathUtils.damp(smoothHold.current, isHolding ? 1 : 0, 5.2, dt);

    const isMacroShot = scrollChoreography.camZ < 3.45;
    const mobileZPull = isMobile ? (isMacroShot ? 1.25 : 1.15) : 0.0;
    const orbitGain =
      (isMobile ? 0.35 : 1.0) *
      (isMacroShot ? 0.52 : prismVortexActive ? 0.65 : 1.0) *
      (dollyActive.current ? 0.25 : 1.0);

    _targetLook.set(scrollChoreography.lookX, scrollChoreography.lookY, scrollChoreography.lookZ);

    const holdPullZ = smoothHold.current * (isMacroShot ? 0.18 : 0.42);
    _basePos.set(
      scrollChoreography.camX * (isMobile ? 0.4 : 1.0),
      scrollChoreography.camY,
      scrollChoreography.camZ + mobileZPull - holdPullZ
    );

    _offset.subVectors(_basePos, _targetLook);

    const yawAngle = -smoothMouseX.current * MAX_YAW_RAD * orbitGain;
    const pitchAngle = smoothMouseY.current * MAX_PITCH_RAD * orbitGain;

    _yawQuat.setFromAxisAngle(_worldUp, yawAngle);
    _offset.applyQuaternion(_yawQuat);

    _rightAxis.crossVectors(_offset, _worldUp);
    if (_rightAxis.lengthSq() > 0.0001) {
      _rightAxis.normalize();
      _pitchQuat.setFromAxisAngle(_rightAxis, pitchAngle);
      _offset.applyQuaternion(_pitchQuat);
    }

    _orbitPos.copy(_targetLook).add(_offset);

    // Sweeping dramatic pullback rate during Hyper-Dolly, weighty Steadicam orbital damp across all 7 angles
    const posLambda = dollyActive.current ? 2.6 : 4.2;
    const lookLambda = dollyActive.current ? 2.8 : 4.6;
    const fovLambda = dollyActive.current ? 2.5 : 4.0;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, _orbitPos.x, posLambda, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, _orbitPos.y, posLambda, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, _orbitPos.z, posLambda, dt);

    _currentLookAt.x = THREE.MathUtils.damp(
      _currentLookAt.x,
      _targetLook.x + smoothMouseX.current * 0.05 * orbitGain,
      lookLambda,
      dt
    );
    _currentLookAt.y = THREE.MathUtils.damp(
      _currentLookAt.y,
      _targetLook.y + smoothMouseY.current * 0.04 * orbitGain,
      lookLambda,
      dt
    );
    _currentLookAt.z = THREE.MathUtils.damp(_currentLookAt.z, _targetLook.z, lookLambda, dt);

    camera.lookAt(_currentLookAt);

    if (camera instanceof THREE.PerspectiveCamera) {
      const targetFov = scrollChoreography.fov + (isMobile ? 4 : 0) + smoothHold.current * 1.8;
      const nextFov = THREE.MathUtils.damp(camera.fov, targetFov, fovLambda, dt);
      if (Math.abs(camera.fov - nextFov) > 0.002) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }
    }

    camera.updateMatrixWorld();
  });

  return null;
}
