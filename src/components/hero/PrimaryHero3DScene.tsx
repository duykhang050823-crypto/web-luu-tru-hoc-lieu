import { lazy, Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, RoundedBox } from "@react-three/drei";
import { createHeroPBRTextures } from "@/components/hero/proceduralTextures";

const LazyHero3DPostFX = lazy(() => import("@/components/hero/Hero3DPostFX"));

interface PrimaryHero3DSceneProps {
  variant?: "public" | "workspace";
  isDark: boolean;
  active: boolean;
  enablePost?: boolean;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  onContextLost: () => void;
}

/** 1. Ngôi sao 5 cánh Extrude vát cạnh mềm (~420 triangles) */
function createStarGeometry() {
  const shape = new THREE.Shape();
  const outerR = 0.39;
  const innerR = 0.185;
  const points = 5;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.13,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.042,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

/** 2. Mảnh ghép trò chơi 3D bo tròn (đồng bộ nhận diện logo Thầy Khang) (~920 triangles) */
function createPuzzleGeometry() {
  const s = 0.255;
  const r = 0.068;
  const shape = new THREE.Shape();
  shape.moveTo(-s + r, -s);
  shape.lineTo(s - r, -s);
  shape.quadraticCurveTo(s, -s, s, -s + r);
  shape.lineTo(s, -0.066);
  shape.absarc(s + 0.096, 0, 0.093, -Math.PI * 0.72, Math.PI * 0.72, false);
  shape.lineTo(s, s - r);
  shape.quadraticCurveTo(s, s, s - r, s);
  shape.lineTo(0.066, s);
  shape.absarc(0, s + 0.096, 0.093, -Math.PI * 0.22, Math.PI * 1.22, false);
  shape.lineTo(-s + r, s);
  shape.quadraticCurveTo(-s, s, -s, s - r);
  shape.lineTo(-s, -s + r);
  shape.quadraticCurveTo(-s, -s, -s + r, -s);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.125,
    bevelEnabled: true,
    bevelThickness: 0.044,
    bevelSize: 0.034,
    bevelSegments: 3,
    curveSegments: 12,
  });
  geo.center();
  return geo;
}

/** 3. Trang giấy sách uốn cong có UV chuẩn hóa để dán PBR CanvasTexture dòng kẻ vở (~360 triangles) */
function createCurvedPageGeometry(side: -1 | 1) {
  const shape = new THREE.Shape();
  const w = 1.26;
  const h = 0.11;
  if (side === -1) {
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(-w * 0.45, 0.165, -w, 0.04);
    shape.lineTo(-w, 0.04 + h);
    shape.quadraticCurveTo(-w * 0.45, 0.165 + h, 0, h * 0.9);
    shape.closePath();
  } else {
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(w * 0.45, 0.165, w, 0.04);
    shape.lineTo(w, 0.04 + h);
    shape.quadraticCurveTo(w * 0.45, 0.165 + h, 0, h * 0.9);
    shape.closePath();
  }
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.32,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.016,
    bevelSegments: 2,
    curveSegments: 12,
  });
  geo.translate(0, 0, -0.66);

  // Chuẩn hóa UV mặt trên theo X/Z để texture dòng kẻ bài học nằm thẳng hàng trên trang sách
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const u = side === -1 ? (x + w) / w : x / w;
    const v = (z + 0.66) / 1.32;
    uv[i * 2] = THREE.MathUtils.clamp(u, 0, 1);
    uv[i * 2 + 1] = THREE.MathUtils.clamp(v, 0, 1);
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

/** 4. Máy bay giấy gấp sắc nét (~16 triangles) */
function createPaperPlaneGeometry() {
  const positions = new Float32Array([
    0, 0, 0.42, -0.34, 0.04, -0.26, -0.04, 0.03, -0.22,
    0, 0, 0.42, 0.04, 0.03, -0.22, 0.34, 0.04, -0.26,
    0, 0, 0.42, -0.04, 0.03, -0.22, 0, -0.11, -0.18,
    0, 0, 0.42, 0, -0.11, -0.18, 0.04, 0.03, -0.22,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * 5. Bệ Diorama Studio điêu khắc theo threejs-terrain-blending:
 * - Bề mặt cong vát có gợn địa hình đồng tâm cực mịn + computeVertexNormals()
 * - Tọa độ UV mặt phẳng tròn khớp hoàn toàn với pedestalMap/pedestalBump/pedestalRoughness
 * - Không dùng đĩa phẳng 1 màu khô cứng (~1,440 triangles)
 */
function createSculptedPedestalGeometry() {
  // LatheGeometry tạo mặt bệ vát cạnh bo tròn mượt từ tâm ra viền (Profile X = bán kính, Y = cao độ)
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.048),
    new THREE.Vector2(0.35, 0.046),
    new THREE.Vector2(0.72, 0.038),
    new THREE.Vector2(1.06, 0.044),
    new THREE.Vector2(1.36, 0.034),
    new THREE.Vector2(1.52, 0.018),
    new THREE.Vector2(1.62, -0.014),
    new THREE.Vector2(1.66, -0.052),
    new THREE.Vector2(1.58, -0.072),
    new THREE.Vector2(0.0, -0.072),
  ];
  const geo = new THREE.LatheGeometry(profile, 48);

  // Điều biến gợn sóng vi mô nhẹ ở rìa ngoài (giữ tâm phẳng để sách neo vững)
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (y > 0.01 && r > 0.85 && r < 1.54) {
      const angle = Math.atan2(z, x);
      const wave = Math.sin(angle * 4) * 0.0045 * ((r - 0.85) / 0.7);
      pos.setY(i, y + wave);
    }
    uv[i * 2] = x / 3.4 + 0.5;
    uv[i * 2 + 1] = z / 3.4 + 0.5;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

/** 6. Các hạt pha lê / chấm tri thức vi mô dùng InstancedMesh (1 draw call duy nhất) */
function StudioOrbitMotes({ isDark }: { isDark: boolean }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = 14;

  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.25;
        const radius = 1.42 + (i % 4) * 0.16;
        const baseY = -0.62 + (i % 5) * 0.26;
        const scale = 0.022 + (i % 3) * 0.011;
        const speed = 0.45 + (i % 4) * 0.14;
        return { angle, radius, baseY, scale, speed, phase: i * 1.17 };
      }),
    [],
  );

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    const inst = meshRef.current;
    if (!inst) return;
    const palette = isDark
      ? ["#38BDF8", "#00B0F0", "#FBBF24", "#CBD5E1"]
      : ["#00B0F0", "#0284C7", "#F59E0B", "#94A3B8"];
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      c.set(palette[i % palette.length]);
      inst.setColorAt(i, c);
    }
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  }, [isDark]);

  useFrame((state) => {
    const inst = meshRef.current;
    if (!inst) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      const a = s.angle + t * 0.12 * (i % 2 === 0 ? 1 : -0.8);
      dummy.position.set(
        Math.cos(a) * s.radius,
        s.baseY + Math.sin(t * s.speed + s.phase) * 0.08,
        Math.sin(a) * s.radius * 0.58,
      );
      dummy.rotation.set(t * 0.4 + s.phase, t * 0.5, 0);
      dummy.scale.setScalar(s.scale);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
      <octahedronGeometry args={[1, 0]} />
      <meshStandardMaterial
        roughness={0.28}
        metalness={0.25}
        envMapIntensity={1.15}
      />
    </instancedMesh>
  );
}

function LearningStudioDiorama({
  variant,
  isDark,
  pointerRef,
}: {
  variant: "public" | "workspace";
  isDark: boolean;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
}) {
  const { gl } = useThree();
  const rootRef = useRef<THREE.Group>(null);
  const bookRef = useRef<THREE.Group>(null);
  const starRef = useRef<THREE.Mesh>(null);
  const puzzleRef = useRef<THREE.Group>(null);
  const sphereRef = useRef<THREE.Group>(null);
  const planeRef = useRef<THREE.Group>(null);
  const pencilRef = useRef<THREE.Group>(null);
  const bulbRef = useRef<THREE.Group>(null);
  const bounceRef = useRef<Record<string, number>>({});

  // Tạo & giải phóng hình học custom
  const starGeo = useMemo(() => createStarGeometry(), []);
  const puzzleGeo = useMemo(() => createPuzzleGeometry(), []);
  const leftPageGeo = useMemo(() => createCurvedPageGeometry(-1), []);
  const rightPageGeo = useMemo(() => createCurvedPageGeometry(1), []);
  const planeGeo = useMemo(() => createPaperPlaneGeometry(), []);
  const pedestalGeo = useMemo(() => createSculptedPedestalGeometry(), []);

  // Tạo & giải phóng bộ Procedural PBR CanvasTexture (chuẩn SRGB + Linear)
  const textures = useMemo(() => {
    const maxAniso = gl?.capabilities?.getMaxAnisotropy?.() ?? 4;
    return createHeroPBRTextures(isDark, maxAniso);
  }, [isDark, gl]);

  useEffect(() => {
    return () => {
      starGeo.dispose();
      puzzleGeo.dispose();
      leftPageGeo.dispose();
      rightPageGeo.dispose();
      planeGeo.dispose();
      pedestalGeo.dispose();
    };
  }, [starGeo, puzzleGeo, leftPageGeo, rightPageGeo, planeGeo, pedestalGeo]);

  useEffect(() => {
    return () => {
      textures.dispose();
    };
  }, [textures]);

  const triggerBounce = (key: string) => {
    bounceRef.current[key] = 1;
  };

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    for (const k of Object.keys(bounceRef.current)) {
      bounceRef.current[k] = THREE.MathUtils.lerp(bounceRef.current[k], 0, 7 * dt);
      if (bounceRef.current[k] < 0.005) bounceRef.current[k] = 0;
    }
    const b = (k: string) => bounceRef.current[k] || 0;

    if (rootRef.current) {
      const targetY = pointerRef.current.x * 0.26 + Math.sin(t * 0.38) * 0.065;
      const targetX = -pointerRef.current.y * 0.13 + 0.15;
      rootRef.current.rotation.y = THREE.MathUtils.lerp(rootRef.current.rotation.y, targetY, 5 * dt);
      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, targetX, 5 * dt);
    }

    if (bookRef.current) {
      const pulse = b("book");
      bookRef.current.position.y = -0.36 + Math.sin(t * 1.1) * 0.05 + pulse * 0.12;
      bookRef.current.rotation.z = Math.sin(t * 0.75) * 0.024;
      bookRef.current.scale.setScalar(1 + pulse * 0.06);
    }

    if (starRef.current) {
      const pulse = b("star");
      starRef.current.position.y = 0.68 + Math.sin(t * 1.5 + 0.6) * 0.055 + pulse * 0.1;
      starRef.current.rotation.y = t * 0.58 + pulse * 1.8;
      starRef.current.rotation.z = Math.sin(t * 1.1) * 0.09;
      starRef.current.scale.setScalar(1 + pulse * 0.14);
    }

    if (puzzleRef.current) {
      const pulse = b("puzzle");
      puzzleRef.current.position.y = 0.24 + Math.sin(t * 1.25 + 1.4) * 0.075 + pulse * 0.1;
      puzzleRef.current.rotation.z = -0.22 + Math.sin(t * 0.9) * 0.11;
      puzzleRef.current.rotation.y = 0.35 + Math.sin(t * 0.65) * 0.24 + pulse * 1.6;
      puzzleRef.current.scale.setScalar(1 + pulse * 0.14);
    }

    if (bulbRef.current) {
      const pulse = b("bulb");
      bulbRef.current.position.y = 0.61 + Math.sin(t * 1.45 + 3.1) * 0.055 + pulse * 0.09;
      bulbRef.current.rotation.z = 0.16 + Math.sin(t * 1.05) * 0.085;
      bulbRef.current.scale.setScalar(1 + pulse * 0.13);
    }

    if (sphereRef.current) {
      const pulse = b("sphere");
      sphereRef.current.position.y = 0.42 + Math.sin(t * 1.35 + 2.4) * 0.075 + pulse * 0.1;
      sphereRef.current.rotation.y = t * 0.4;
      sphereRef.current.scale.setScalar(1 + pulse * 0.14);
    }

    if (planeRef.current) {
      const pulse = b("plane");
      planeRef.current.position.y = 0.65 + Math.sin(t * 1.65 + 4.4) * 0.055 + pulse * 0.09;
      planeRef.current.position.x = 0.98 + Math.cos(t * 0.8) * 0.045;
      planeRef.current.rotation.z = -0.25 + Math.sin(t * 1.3) * 0.08;
      planeRef.current.rotation.y = -0.75 + Math.sin(t * 0.7) * 0.12;
    }

    if (pencilRef.current) {
      const pulse = b("pencil");
      pencilRef.current.position.y = -0.2 + Math.sin(t * 1.2 + 5.0) * 0.058 + pulse * 0.1;
      pencilRef.current.rotation.z = -0.58 + Math.sin(t * 0.85) * 0.06;
      pencilRef.current.rotation.y = 0.4 + t * 0.25;
      pencilRef.current.scale.setScalar(1 + pulse * 0.14);
    }
  });

  const scale = variant === "workspace" ? 0.94 : 0.98;
  const coverColor = isDark ? "#00B0F0" : "#0077B6";
  const spineColor = isDark ? "#0077B6" : "#005A8D";

  return (
    <group ref={rootRef} scale={scale} position={[0, 0.07, 0]}>
      {/* BỆ DIORAMA ĐIÊU KHẮC PHA SỨ – LAM XÁM (threejs-terrain-blending + PBR) */}
      <group position={[0, -0.84, 0]}>
        <mesh geometry={pedestalGeo} receiveShadow>
          <meshStandardMaterial
            map={textures.pedestalMap}
            bumpMap={textures.pedestalBump}
            bumpScale={0.014}
            roughnessMap={textures.pedestalRoughness}
            roughness={1.0}
            metalness={isDark ? 0.22 : 0.06}
            envMapIntensity={isDark ? 1.05 : 0.9}
          />
        </mesh>
        {/* Vòng viền lam mảnh khảm trên gờ bệ (polygonOffset chống Z-fighting) */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.036, 0]}>
          <ringGeometry args={[1.38, 1.44, 56]} />
          <meshStandardMaterial
            color="#00B0F0"
            emissive="#00B0F0"
            emissiveIntensity={isDark ? 0.85 : 0.35}
            roughness={0.28}
            metalness={0.18}
            transparent
            opacity={isDark ? 0.82 : 0.56}
            polygonOffset
            polygonOffsetFactor={-1}
          />
        </mesh>
      </group>

      {/* Hạt tinh thể vi mô bay quỹ đạo bằng InstancedMesh (1 draw call) */}
      <StudioOrbitMotes isDark={isDark} />

      {/* 1. QUYỂN SÁCH / PHIẾU HỌC TẬP MỞ 3D VỚI PBR VÂN GIẤY & BÌA VẢI DỆT */}
      <group
        ref={bookRef}
        position={[0, -0.36, 0.08]}
        onClick={(e) => {
          e.stopPropagation();
          triggerBounce("book");
        }}
      >
        {/* Gáy sách bo cong bọc vải */}
        <mesh position={[0, -0.03, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.11, 0.11, 1.48, 20]} />
          <meshStandardMaterial
            color={spineColor}
            bumpMap={textures.coverBump}
            bumpScale={0.012}
            roughnessMap={textures.coverRoughness}
            roughness={0.95}
            metalness={0.08}
            envMapIntensity={0.95}
          />
        </mesh>

        {/* Bìa trái & trang cong trái (vân giấy + dòng kẻ vở Tiểu học) */}
        <group position={[-0.04, 0, 0]}>
          <RoundedBox
            args={[1.42, 0.085, 1.46]}
            radius={0.036}
            smoothness={3}
            position={[-0.72, 0.02, 0]}
            rotation={[0, 0, -0.14]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color={coverColor}
              bumpMap={textures.coverBump}
              bumpScale={0.012}
              roughnessMap={textures.coverRoughness}
              roughness={0.92}
              metalness={0.08}
              envMapIntensity={1.0}
            />
          </RoundedBox>
          <mesh geometry={leftPageGeo} position={[0, 0.04, 0]} castShadow receiveShadow>
            <meshStandardMaterial
              map={textures.paperMap}
              bumpMap={textures.paperBump}
              bumpScale={0.008}
              roughnessMap={textures.paperRoughness}
              roughness={0.98}
              metalness={0.02}
              envMapIntensity={0.72}
            />
          </mesh>
          {/* Thanh tiêu đề nổi nhẹ trên trang trái */}
          <RoundedBox args={[0.66, 0.02, 0.1]} radius={0.01} smoothness={2} position={[-0.64, 0.225, -0.32]} rotation={[0, 0, -0.04]}>
            <meshStandardMaterial color="#00B0F0" roughness={0.42} metalness={0.08} />
          </RoundedBox>
        </group>

        {/* Bìa phải & trang cong phải */}
        <group position={[0.04, 0, 0]}>
          <RoundedBox
            args={[1.42, 0.085, 1.46]}
            radius={0.036}
            smoothness={3}
            position={[0.72, 0.02, 0]}
            rotation={[0, 0, 0.14]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color={coverColor}
              bumpMap={textures.coverBump}
              bumpScale={0.012}
              roughnessMap={textures.coverRoughness}
              roughness={0.92}
              metalness={0.08}
              envMapIntensity={1.0}
            />
          </RoundedBox>
          <mesh geometry={rightPageGeo} position={[0, 0.04, 0]} castShadow receiveShadow>
            <meshStandardMaterial
              map={textures.paperMap}
              bumpMap={textures.paperBump}
              bumpScale={0.008}
              roughnessMap={textures.paperRoughness}
              roughness={0.98}
              metalness={0.02}
              envMapIntensity={0.72}
            />
          </mesh>
          {/* Ô minh họa phiếu bài tập nổi sắc nét */}
          <RoundedBox args={[0.68, 0.022, 0.42]} radius={0.014} smoothness={2} position={[0.62, 0.225, -0.14]} rotation={[0, 0, 0.04]}>
            <meshPhysicalMaterial
              color="#BAE6FD"
              roughness={0.34}
              metalness={0.04}
              clearcoat={0.5}
              clearcoatRoughness={0.28}
            />
          </RoundedBox>
        </group>

        {/* Dải ruy-băng vàng hổ phách đánh dấu trang có chất liệu lụa satin */}
        <RoundedBox
          args={[0.13, 0.03, 0.62]}
          radius={0.014}
          smoothness={2}
          position={[0.08, 0.085, 0.58]}
          rotation={[0.28, 0, 0]}
          castShadow
        >
          <meshPhysicalMaterial
            color="#F59E0B"
            roughness={0.38}
            metalness={0.14}
            sheen={0.75}
            sheenRoughness={0.4}
            sheenColor="#FEF3C7"
          />
        </RoundedBox>
      </group>

      {/* 2. NGÔI SAO TRI THỨC 5 CÁNH VÁT CẠNH (Ánh kim vàng satin + viền phát sáng nhẹ chọn lọc cho Bloom) */}
      <mesh
        ref={starRef}
        geometry={starGeo}
        position={[0, 0.68, 0.08]}
        castShadow
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          triggerBounce("star");
        }}
      >
        <meshPhysicalMaterial
          color="#FBBF24"
          emissive="#F59E0B"
          emissiveIntensity={isDark ? 1.25 : 0.48}
          toneMapped={!isDark}
          roughness={0.22}
          metalness={0.32}
          clearcoat={0.85}
          clearcoatRoughness={0.16}
          envMapIntensity={1.2}
        />
      </mesh>

      {/* 3. MẢNH GHÉP TRÒ CHƠI 3D (Bề mặt clay micro-grain lam sáng #00B0F0) */}
      <group
        ref={puzzleRef}
        position={[-1.48, 0.24, 0.24]}
        onClick={(e) => {
          e.stopPropagation();
          triggerBounce("puzzle");
        }}
      >
        <mesh geometry={puzzleGeo} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#00B0F0"
            bumpMap={textures.coverBump}
            bumpScale={0.01}
            roughnessMap={textures.coverRoughness}
            roughness={0.78}
            metalness={0.08}
            clearcoat={0.45}
            clearcoatRoughness={0.32}
            envMapIntensity={1.1}
          />
        </mesh>
      </group>

      {/* 4. BÓNG ĐÈN TRI THỨC KÍNH TRONG + DÂY TÓC EMISSIVE (Tâm điểm Selective Bloom) */}
      <group
        ref={bulbRef}
        position={[-0.98, 0.61, -0.32]}
        onClick={(e) => {
          e.stopPropagation();
          triggerBounce("bulb");
        }}
      >
        {/* Vỏ thủy tinh trong bóng */}
        <mesh position={[0, 0.1, 0]}>
          <sphereGeometry args={[0.215, 24, 24]} />
          <meshPhysicalMaterial
            color="#FEF9C3"
            roughness={0.12}
            metalness={0.02}
            transmission={0.58}
            thickness={0.32}
            ior={1.45}
            clearcoat={1}
            clearcoatRoughness={0.08}
            envMapIntensity={1.25}
          />
        </mesh>
        {/* Dây tóc lõi sáng phát quang chọn lọc (luminance > 1.1 cho Bloom tinh tế, không làm chói trang sách) */}
        <mesh position={[0, 0.1, 0]}>
          <sphereGeometry args={[0.085, 16, 16]} />
          <meshStandardMaterial
            color="#FFFBEB"
            emissive="#FBBF24"
            emissiveIntensity={isDark ? 2.1 : 1.55}
            toneMapped={false}
            roughness={0.2}
          />
        </mesh>
        {/* Đui kim loại satin */}
        <mesh position={[0, -0.125, 0]} castShadow>
          <cylinderGeometry args={[0.095, 0.08, 0.12, 18]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.24} metalness={0.82} envMapIntensity={1.2} />
        </mesh>
      </group>

      {/* 5. HÌNH CẦU ACRYLIC BÁN TRONG SUỐT KHÚC XẠ THẬT */}
      <group
        ref={sphereRef}
        position={[1.5, 0.42, -0.06]}
        onClick={(e) => {
          e.stopPropagation();
          triggerBounce("sphere");
        }}
      >
        <mesh>
          <sphereGeometry args={[0.3, 28, 28]} />
          <meshPhysicalMaterial
            color={isDark ? "#7DD3FC" : "#E6F6FE"}
            roughness={0.12}
            metalness={0.02}
            transmission={0.52}
            thickness={0.55}
            ior={1.38}
            clearcoat={1}
            clearcoatRoughness={0.1}
            envMapIntensity={1.25}
          />
        </mesh>
        {/* Lõi xanh lam satin phản sáng trong khối acrylic */}
        <mesh>
          <sphereGeometry args={[0.115, 18, 18]} />
          <meshStandardMaterial
            color="#00B0F0"
            emissive="#00B0F0"
            emissiveIntensity={isDark ? 0.65 : 0.2}
            roughness={0.28}
            metalness={0.26}
          />
        </mesh>
      </group>

      {/* 6. MÁY BAY GIẤY GẤP SẮC NÉT CÓ VÂN GIẤY NHẸ */}
      <group
        ref={planeRef}
        position={[0.98, 0.65, -0.16]}
        scale={0.92}
        onClick={(e) => {
          e.stopPropagation();
          triggerBounce("plane");
        }}
      >
        <mesh geometry={planeGeo} castShadow>
          <meshStandardMaterial
            color={isDark ? "#E0F2FE" : "#7DD3FC"}
            bumpMap={textures.paperBump}
            bumpScale={0.005}
            roughness={0.44}
            metalness={0.06}
            side={THREE.DoubleSide}
            envMapIntensity={0.95}
          />
        </mesh>
      </group>

      {/* 7. CHIẾC BÚT CHÌ 3D TIỂU HỌC: gỗ sơn mờ + khâu kim loại satin + tẩy cao su lì */}
      <group
        ref={pencilRef}
        position={[1.56, -0.2, 0.46]}
        onClick={(e) => {
          e.stopPropagation();
          triggerBounce("pencil");
        }}
      >
        {/* Thân lục giác vân gỗ sơn vàng ấm */}
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.095, 0.095, 0.68, 6]} />
          <meshStandardMaterial
            map={textures.woodMap}
            roughnessMap={textures.woodRoughness}
            roughness={0.85}
            metalness={0.06}
            envMapIntensity={0.9}
          />
        </mesh>
        {/* Đầu gỗ tự nhiên vót nhọn */}
        <mesh position={[0, 0.45, 0]} castShadow>
          <coneGeometry args={[0.095, 0.22, 6]} />
          <meshStandardMaterial color="#FDE68A" roughness={0.78} metalness={0.02} />
        </mesh>
        {/* Ngòi chì than chì */}
        <mesh position={[0, 0.535, 0]} castShadow>
          <coneGeometry args={[0.032, 0.075, 6]} />
          <meshStandardMaterial color="#0F1E2E" roughness={0.36} metalness={0.28} />
        </mesh>
        {/* Khâu nhôm satin bóng giữ tẩy */}
        <mesh position={[0, -0.375, 0]} castShadow>
          <cylinderGeometry args={[0.098, 0.098, 0.085, 16]} />
          <meshStandardMaterial color="#D8DDE4" roughness={0.22} metalness={0.86} envMapIntensity={1.25} />
        </mesh>
        {/* Cục tẩy cao su hồng san hô dịu */}
        <mesh position={[0, -0.455, 0]} castShadow>
          <cylinderGeometry args={[0.092, 0.092, 0.1, 16]} />
          <meshStandardMaterial color="#FB7185" roughness={0.86} metalness={0.02} />
        </mesh>
      </group>
    </group>
  );
}

export default function PrimaryHero3DScene({
  variant = "public",
  isDark,
  active,
  enablePost = true,
  pointerRef,
  onContextLost,
}: PrimaryHero3DSceneProps) {
  return (
    <Canvas
      shadows="soft"
      dpr={[1, 1.5]}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 0.45, 4.86], fov: 35 }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
        outputColorSpace: THREE.SRGBColorSpace,
        // Tránh double tone mapping (threejs-cinematic-post): khi bật EffectComposer sẽ dùng ToneMapping pass
        toneMapping: enablePost ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping,
        toneMappingExposure: isDark ? 1.04 : 1.06,
      }}
      onCreated={({ gl }) => {
        const canvas = gl.domElement;
        const handleLost = (e: Event) => {
          e.preventDefault();
          onContextLost();
        };
        canvas.addEventListener("webglcontextlost", handleLost, false);
      }}
      className="size-full touch-pan-y cursor-grab active:cursor-grabbing"
    >
      {/* Môi trường phản sáng Studio HDRI IBL bake 1 frame (PMREM Lightformers chuẩn threejs-hdri-lighting) */}
      <Environment resolution={256} frames={1} environmentIntensity={isDark ? 0.78 : 0.92}>
        {/* Softbox Key trên cao */}
        <Lightformer form="rect" intensity={2.4} position={[2, 5.5, 3]} scale={[8, 4, 1]} color="#FFFDF7" />
        {/* Vòng Fill lam thương hiệu bên trái */}
        <Lightformer form="ring" intensity={2.0} position={[-5, 2.2, 2.4]} scale={[4.2, 4.2, 1]} color="#00B0F0" />
        {/* Tấm Fill xám bạc trung tính bên phải */}
        <Lightformer form="rect" intensity={1.35} position={[5.2, 1.2, -1.5]} scale={[5, 3.2, 1]} color="#D8D8D8" />
        {/* Đèn Rim tách viền phía sau */}
        <Lightformer form="rect" intensity={1.65} position={[0, 2.6, -5]} scale={[6, 2, 1]} color="#7DD3FC" />
        {/* Ánh sáng hắt nền dưới */}
        <Lightformer
          form="circle"
          intensity={isDark ? 0.65 : 1.15}
          position={[0, -4, 2]}
          scale={[6, 6, 1]}
          color={isDark ? "#1E3A5F" : "#E0F2FE"}
        />
      </Environment>

      {/* Ánh sáng Studio có kiểm soát (KHÔNG đẩy Ambient quá cao để giữ độ khối thật của PBR & bóng đổ) */}
      <ambientLight intensity={isDark ? 0.16 : 0.22} />
      <hemisphereLight
        args={[isDark ? "#BAE6FD" : "#FFFFFF", isDark ? "#0B1626" : "#DCE7F2", isDark ? 0.28 : 0.36]}
      />
      {/* Key Light khớp vị trí softbox trên phải, bật PCFSoftShadowMap với frustum ôm chặt diorama */}
      <directionalLight
        position={[3.8, 5.8, 4.2]}
        intensity={isDark ? 2.05 : 2.35}
        color="#FFF8EC"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={1}
        shadow-camera-far={16}
        shadow-camera-left={-3.2}
        shadow-camera-right={3.2}
        shadow-camera-top={3.2}
        shadow-camera-bottom={-3.2}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
      />
      {/* Rim Light lam sáng phía trái & Fill bạc đối diện */}
      <pointLight position={[-4.2, 2.2, 2.8]} intensity={isDark ? 1.55 : 1.05} color="#00B0F0" distance={12} decay={2} />
      <pointLight position={[3.4, -1.2, -3.0]} intensity={isDark ? 0.85 : 0.65} color="#D8D8D8" distance={10} decay={2} />

      <LearningStudioDiorama variant={variant} isDark={isDark} pointerRef={pointerRef} />

      {/* Bóng tiếp đất mềm ContactShadows (bake 1 frame, đổi theo Sáng/Tối) */}
      <ContactShadows
        key={isDark ? "shadows-dark" : "shadows-light"}
        position={[0, -0.8, 0]}
        opacity={isDark ? 0.48 : 0.28}
        scale={5.8}
        blur={2.2}
        far={2.6}
        frames={1}
        resolution={256}
        color={isDark ? "#020617" : "#0B385C"}
      />

      {/* Hậu kỳ tinh tế chỉ tải & chạy trên Desktop (Selective Bloom > 1.08 + ACES Filmic) */}
      {enablePost && (
        <Suspense fallback={null}>
          <LazyHero3DPostFX isDark={isDark} />
        </Suspense>
      )}
    </Canvas>
  );
}
