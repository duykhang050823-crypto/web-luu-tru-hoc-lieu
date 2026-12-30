import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, RoundedBox } from "@react-three/drei";

interface PrimaryHero3DSceneProps {
  variant?: "public" | "workspace";
  isDark: boolean;
  active: boolean;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  onContextLost: () => void;
}

/** 1. Ngôi sao 5 cánh Extrude vát cạnh mềm (~360 triangles) */
function createStarGeometry() {
  const shape = new THREE.Shape();
  const outerR = 0.38;
  const innerR = 0.18;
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
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

/** 2. Mảnh ghép trò chơi 3D bo tròn (đồng bộ nhận diện logo Thầy Khang) (~800 triangles) */
function createPuzzleGeometry() {
  const s = 0.25;
  const r = 0.065;
  const shape = new THREE.Shape();
  shape.moveTo(-s + r, -s);
  shape.lineTo(s - r, -s);
  shape.quadraticCurveTo(s, -s, s, -s + r);
  // Nút lồi bên phải
  shape.lineTo(s, -0.065);
  shape.absarc(s + 0.095, 0, 0.092, -Math.PI * 0.72, Math.PI * 0.72, false);
  shape.lineTo(s, s - r);
  shape.quadraticCurveTo(s, s, s - r, s);
  // Nút lồi phía trên
  shape.lineTo(0.065, s);
  shape.absarc(0, s + 0.095, 0.092, -Math.PI * 0.22, Math.PI * 1.22, false);
  shape.lineTo(-s + r, s);
  shape.quadraticCurveTo(-s, s, -s, s - r);
  shape.lineTo(-s, -s + r);
  shape.quadraticCurveTo(-s, -s, -s + r, -s);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.032,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.center();
  return geo;
}

/** 3. Trang giấy sách uốn cong nhẹ từ gáy sách (~300 triangles) */
function createCurvedPageGeometry(side: -1 | 1) {
  const shape = new THREE.Shape();
  const w = 1.26;
  const h = 0.11;
  if (side === -1) {
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(-w * 0.45, 0.16, -w, 0.04);
    shape.lineTo(-w, 0.04 + h);
    shape.quadraticCurveTo(-w * 0.45, 0.16 + h, 0, h * 0.9);
    shape.closePath();
  } else {
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(w * 0.45, 0.16, w, 0.04);
    shape.lineTo(w, 0.04 + h);
    shape.quadraticCurveTo(w * 0.45, 0.16 + h, 0, h * 0.9);
    shape.closePath();
  }
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.32,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.015,
    bevelSegments: 1,
    curveSegments: 10,
  });
  geo.translate(0, 0, -0.66);
  return geo;
}

/** 4. Máy bay giấy gấp sắc nét (~16 triangles) */
function createPaperPlaneGeometry() {
  const positions = new Float32Array([
    // Cánh trái trên
    0, 0, 0.42, -0.34, 0.04, -0.26, -0.04, 0.03, -0.22,
    // Cánh phải trên
    0, 0, 0.42, 0.04, 0.03, -0.22, 0.34, 0.04, -0.26,
    // Sống thân trái
    0, 0, 0.42, -0.04, 0.03, -0.22, 0, -0.11, -0.18,
    // Sống thân phải
    0, 0, 0.42, 0, -0.11, -0.18, 0.04, 0.03, -0.22,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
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
  const rootRef = useRef<THREE.Group>(null);
  const bookRef = useRef<THREE.Group>(null);
  const starRef = useRef<THREE.Mesh>(null);
  const puzzleRef = useRef<THREE.Group>(null);
  const sphereRef = useRef<THREE.Group>(null);
  const planeRef = useRef<THREE.Group>(null);
  const pencilRef = useRef<THREE.Group>(null);
  const bulbRef = useRef<THREE.Group>(null);
  const bounceRef = useRef<Record<string, number>>({});

  const starGeo = useMemo(() => createStarGeometry(), []);
  const puzzleGeo = useMemo(() => createPuzzleGeometry(), []);
  const leftPageGeo = useMemo(() => createCurvedPageGeometry(-1), []);
  const rightPageGeo = useMemo(() => createCurvedPageGeometry(1), []);
  const planeGeo = useMemo(() => createPaperPlaneGeometry(), []);

  useEffect(() => {
    return () => {
      starGeo.dispose();
      puzzleGeo.dispose();
      leftPageGeo.dispose();
      rightPageGeo.dispose();
      planeGeo.dispose();
    };
  }, [starGeo, puzzleGeo, leftPageGeo, rightPageGeo, planeGeo]);

  const triggerBounce = (key: string) => {
    bounceRef.current[key] = 1;
  };

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    // Giảm dần xung nảy tương tác khi click/hover
    for (const k of Object.keys(bounceRef.current)) {
      bounceRef.current[k] = THREE.MathUtils.lerp(bounceRef.current[k], 0, 7 * dt);
      if (bounceRef.current[k] < 0.005) bounceRef.current[k] = 0;
    }
    const b = (k: string) => bounceRef.current[k] || 0;

    // Nghiêng nhẹ toàn cụm theo con trỏ chuột (mượt bằng lerp, không cướp cuộn trang)
    if (rootRef.current) {
      const targetY = pointerRef.current.x * 0.28 + Math.sin(t * 0.4) * 0.07;
      const targetX = -pointerRef.current.y * 0.14 + 0.15;
      rootRef.current.rotation.y = THREE.MathUtils.lerp(rootRef.current.rotation.y, targetY, 5 * dt);
      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, targetX, 5 * dt);
    }

    // 1. Quyển sách mở trung tâm trôi nhịp sóng sin chậm
    if (bookRef.current) {
      const pulse = b("book");
      bookRef.current.position.y = -0.36 + Math.sin(t * 1.1) * 0.055 + pulse * 0.12;
      bookRef.current.rotation.z = Math.sin(t * 0.75) * 0.025;
      const s = 1 + pulse * 0.06;
      bookRef.current.scale.setScalar(s);
    }

    // 2. Ngôi sao tri thức (giữ trong khung an toàn, không chạm mép trên)
    if (starRef.current) {
      const pulse = b("star");
      starRef.current.position.y = 0.78 + Math.sin(t * 1.5 + 0.6) * 0.075 + pulse * 0.12;
      starRef.current.rotation.y = t * 0.6 + pulse * 1.8;
      starRef.current.rotation.z = Math.sin(t * 1.1) * 0.1;
      starRef.current.scale.setScalar(1 + pulse * 0.16);
    }

    // 3. Mảnh ghép trò chơi 3D (trái)
    if (puzzleRef.current) {
      const pulse = b("puzzle");
      puzzleRef.current.position.y = 0.24 + Math.sin(t * 1.25 + 1.4) * 0.08 + pulse * 0.1;
      puzzleRef.current.rotation.z = -0.22 + Math.sin(t * 0.9) * 0.12;
      puzzleRef.current.rotation.y = 0.35 + Math.sin(t * 0.65) * 0.25 + pulse * 1.6;
      puzzleRef.current.scale.setScalar(1 + pulse * 0.14);
    }

    // 4. Bóng đèn tri thức phát sáng nhẹ (trái trên)
    if (bulbRef.current) {
      const pulse = b("bulb");
      bulbRef.current.position.y = 0.68 + Math.sin(t * 1.45 + 3.1) * 0.07 + pulse * 0.1;
      bulbRef.current.rotation.z = 0.16 + Math.sin(t * 1.05) * 0.1;
      bulbRef.current.scale.setScalar(1 + pulse * 0.14);
    }

    // 5. Hình cầu acrylic bán trong suốt (phải trên)
    if (sphereRef.current) {
      const pulse = b("sphere");
      sphereRef.current.position.y = 0.42 + Math.sin(t * 1.35 + 2.4) * 0.08 + pulse * 0.1;
      sphereRef.current.rotation.y = t * 0.4;
      sphereRef.current.scale.setScalar(1 + pulse * 0.14);
    }

    // 6. Máy bay giấy gấp sắc nét (trên phải gần sao)
    if (planeRef.current) {
      const pulse = b("plane");
      planeRef.current.position.y = 0.72 + Math.sin(t * 1.65 + 4.4) * 0.07 + pulse * 0.1;
      planeRef.current.position.x = 0.98 + Math.cos(t * 0.8) * 0.05;
      planeRef.current.rotation.z = -0.25 + Math.sin(t * 1.3) * 0.08;
      planeRef.current.rotation.y = -0.75 + Math.sin(t * 0.7) * 0.12;
    }

    // 7. Bút chì 3D Tiểu học (dưới phải, gọn trong khung nhỏ)
    if (pencilRef.current) {
      const pulse = b("pencil");
      pencilRef.current.position.y = -0.2 + Math.sin(t * 1.2 + 5.0) * 0.06 + pulse * 0.1;
      pencilRef.current.rotation.z = -0.58 + Math.sin(t * 0.85) * 0.06;
      pencilRef.current.rotation.y = 0.4 + t * 0.25;
      pencilRef.current.scale.setScalar(1 + pulse * 0.14);
    }
  });

  const scale = variant === "workspace" ? 0.94 : 0.98;
  const pageColor = isDark ? "#E6EEF6" : "#F8FAFC";
  const coverColor = isDark ? "#00B0F0" : "#0077B6";
  const spineColor = isDark ? "#0077B6" : "#005F92";

  return (
    <group ref={rootRef} scale={scale} position={[0, 0.08, 0]}>
      {/* BỆ ĐĨA ÁNH SÁNG MỜ NEO KHÔNG GIAN 3D (chuyển mượt Sáng / Tối) */}
      <group position={[0, -0.84, 0]}>
        <mesh receiveShadow>
          <cylinderGeometry args={[1.55, 1.65, 0.055, 40]} />
          <meshStandardMaterial
            color={isDark ? "#0B1B2E" : "#E8F0F7"}
            roughness={isDark ? 0.35 : 0.55}
            metalness={isDark ? 0.35 : 0.08}
            transparent
            opacity={isDark ? 0.72 : 0.86}
          />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.032, 0]}>
          <ringGeometry args={[1.45, 1.52, 48]} />
          <meshStandardMaterial
            color="#00B0F0"
            emissive="#00B0F0"
            emissiveIntensity={isDark ? 0.72 : 0.28}
            roughness={0.32}
            transparent
            opacity={isDark ? 0.78 : 0.52}
          />
        </mesh>
      </group>

      {/* 1. QUYỂN SÁCH / PHIẾU HỌC TẬP MỞ 3D VỚI TRANG CONG MỀM */}
      <group
        ref={bookRef}
        position={[0, -0.36, 0.08]}
        onClick={(e) => {
          e.stopPropagation();
          triggerBounce("book");
        }}
      >
        {/* Gáy sách bo cong */}
        <mesh position={[0, -0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.11, 0.11, 1.48, 16]} />
          <meshStandardMaterial color={spineColor} roughness={0.48} metalness={0.12} />
        </mesh>

        {/* Bìa trái & trang cong trái */}
        <group position={[-0.04, 0, 0]}>
          <RoundedBox args={[1.42, 0.085, 1.46]} radius={0.035} smoothness={2} position={[-0.72, 0.02, 0]} rotation={[0, 0, -0.14]}>
            <meshStandardMaterial color={coverColor} roughness={0.46} metalness={0.1} />
          </RoundedBox>
          <mesh geometry={leftPageGeo} position={[0, 0.04, 0]}>
            <meshStandardMaterial color={pageColor} roughness={0.62} metalness={0.04} />
          </mesh>
          {/* Vạch tiêu đề & dòng minh họa trang trái */}
          <RoundedBox args={[0.68, 0.022, 0.11]} radius={0.01} smoothness={1} position={[-0.64, 0.22, -0.32]} rotation={[0, 0, -0.04]}>
            <meshStandardMaterial color="#00B0F0" roughness={0.45} metalness={0.06} />
          </RoundedBox>
          <RoundedBox args={[0.82, 0.02, 0.07]} radius={0.01} smoothness={1} position={[-0.62, 0.22, -0.06]} rotation={[0, 0, -0.04]}>
            <meshStandardMaterial color="#CBD5E1" roughness={0.6} metalness={0.04} />
          </RoundedBox>
          <RoundedBox args={[0.74, 0.02, 0.07]} radius={0.01} smoothness={1} position={[-0.65, 0.22, 0.16]} rotation={[0, 0, -0.04]}>
            <meshStandardMaterial color="#D8D8D8" roughness={0.6} metalness={0.04} />
          </RoundedBox>
        </group>

        {/* Bìa phải & trang cong phải */}
        <group position={[0.04, 0, 0]}>
          <RoundedBox args={[1.42, 0.085, 1.46]} radius={0.035} smoothness={2} position={[0.72, 0.02, 0]} rotation={[0, 0, 0.14]}>
            <meshStandardMaterial color={coverColor} roughness={0.46} metalness={0.1} />
          </RoundedBox>
          <mesh geometry={rightPageGeo} position={[0, 0.04, 0]}>
            <meshStandardMaterial color={pageColor} roughness={0.62} metalness={0.04} />
          </mesh>
          {/* Ô minh họa phiếu bài tập màu lam dịu */}
          <RoundedBox args={[0.68, 0.024, 0.44]} radius={0.014} smoothness={1} position={[0.62, 0.22, -0.14]} rotation={[0, 0, 0.04]}>
            <meshStandardMaterial color="#BAE6FD" roughness={0.5} metalness={0.05} />
          </RoundedBox>
          <RoundedBox args={[0.78, 0.02, 0.07]} radius={0.01} smoothness={1} position={[0.62, 0.22, 0.28]} rotation={[0, 0, 0.04]}>
            <meshStandardMaterial color="#D8D8D8" roughness={0.6} metalness={0.04} />
          </RoundedBox>
        </group>

        {/* Dải ruy-băng vàng hổ phách đánh dấu trang */}
        <RoundedBox args={[0.13, 0.032, 0.62]} radius={0.014} smoothness={1} position={[0.08, 0.08, 0.58]} rotation={[0.28, 0, 0]}>
          <meshStandardMaterial color="#F59E0B" roughness={0.42} metalness={0.12} />
        </RoundedBox>
      </group>

      {/* 2. NGÔI SAO TRI THỨC 5 CÁNH VÁT CẠNH */}
      <mesh
        ref={starRef}
        geometry={starGeo}
        position={[0, 0.78, 0.08]}
        onClick={(e) => {
          e.stopPropagation();
          triggerBounce("star");
        }}
      >
        <meshStandardMaterial
          color="#FBBF24"
          emissive="#F59E0B"
          emissiveIntensity={isDark ? 0.42 : 0.16}
          roughness={0.34}
          metalness={0.18}
        />
      </mesh>

      {/* 3. MẢNH GHÉP TRÒ CHƠI 3D (PUZZLE PIECE LAM SÁNG #00B0F0) */}
      <group
        ref={puzzleRef}
        position={[-1.48, 0.24, 0.24]}
        onClick={(e) => {
          e.stopPropagation();
          triggerBounce("puzzle");
        }}
      >
        <mesh geometry={puzzleGeo}>
          <meshStandardMaterial color="#00B0F0" roughness={0.42} metalness={0.1} />
        </mesh>
      </group>

      {/* 4. BÓNG ĐÈN TRI THỨC KÍNH MỜ PHÁT SÁNG NHẸ */}
      <group
        ref={bulbRef}
        position={[-0.98, 0.68, -0.32]}
        onClick={(e) => {
          e.stopPropagation();
          triggerBounce("bulb");
        }}
      >
        <mesh position={[0, 0.1, 0]}>
          <sphereGeometry args={[0.21, 22, 22]} />
          <meshPhysicalMaterial
            color="#FEF08A"
            emissive="#F59E0B"
            emissiveIntensity={isDark ? 0.62 : 0.28}
            roughness={0.28}
            metalness={0.04}
            clearcoat={0.75}
            clearcoatRoughness={0.2}
          />
        </mesh>
        <mesh position={[0, -0.12, 0]}>
          <cylinderGeometry args={[0.095, 0.08, 0.12, 14]} />
          <meshStandardMaterial color="#D8D8D8" roughness={0.35} metalness={0.38} />
        </mesh>
      </group>

      {/* 5. HÌNH CẦU ACRYLIC BÁN TRONG SUỐT (MeshPhysicalMaterial NHẸ) */}
      <group
        ref={sphereRef}
        position={[1.5, 0.42, -0.06]}
        onClick={(e) => {
          e.stopPropagation();
          triggerBounce("sphere");
        }}
      >
        <mesh>
          <sphereGeometry args={[0.3, 26, 26]} />
          <meshPhysicalMaterial
            color={isDark ? "#7DD3FC" : "#E0F5FE"}
            roughness={0.14}
            metalness={0.04}
            transmission={0.42}
            thickness={0.45}
            ior={1.36}
            clearcoat={1}
            clearcoatRoughness={0.12}
          />
        </mesh>
        {/* Lõi xám bạc / lam nhỏ tạo khúc xạ bên trong */}
        <mesh>
          <sphereGeometry args={[0.12, 16, 16]} />
          <meshStandardMaterial color="#00B0F0" roughness={0.35} metalness={0.2} />
        </mesh>
      </group>

      {/* 6. MÁY BAY GIẤY GẤP SẮC NÉT (nổi bật rõ trên cả nền Sáng & Tối) */}
      <group
        ref={planeRef}
        position={[0.98, 0.72, -0.16]}
        scale={0.92}
        onClick={(e) => {
          e.stopPropagation();
          triggerBounce("plane");
        }}
      >
        <mesh geometry={planeGeo}>
          <meshStandardMaterial
            color={isDark ? "#E0F2FE" : "#7DD3FC"}
            roughness={0.38}
            metalness={0.08}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* 7. CHIẾC BÚT CHÌ 3D TIỂU HỌC */}
      <group
        ref={pencilRef}
        position={[1.56, -0.2, 0.46]}
        onClick={(e) => {
          e.stopPropagation();
          triggerBounce("pencil");
        }}
      >
        {/* Thân lục giác vàng ấm */}
        <mesh>
          <cylinderGeometry args={[0.095, 0.095, 0.68, 6]} />
          <meshStandardMaterial color="#FBBF24" roughness={0.44} metalness={0.08} />
        </mesh>
        {/* Đầu gỗ vót nhọn */}
        <mesh position={[0, 0.45, 0]}>
          <coneGeometry args={[0.095, 0.22, 6]} />
          <meshStandardMaterial color="#FDE68A" roughness={0.65} metalness={0.02} />
        </mesh>
        {/* Ngòi chì đậm */}
        <mesh position={[0, 0.535, 0]}>
          <coneGeometry args={[0.032, 0.075, 6]} />
          <meshStandardMaterial color="#0F1E2E" roughness={0.4} metalness={0.15} />
        </mesh>
        {/* Khâu bạc giữ tẩy */}
        <mesh position={[0, -0.375, 0]}>
          <cylinderGeometry args={[0.098, 0.098, 0.08, 12]} />
          <meshStandardMaterial color="#D8D8D8" roughness={0.3} metalness={0.5} />
        </mesh>
        {/* Cục tẩy hồng san hô dịu */}
        <mesh position={[0, -0.455, 0]}>
          <cylinderGeometry args={[0.092, 0.092, 0.1, 12]} />
          <meshStandardMaterial color="#FB7185" roughness={0.55} metalness={0.04} />
        </mesh>
      </group>
    </group>
  );
}

export default function PrimaryHero3DScene({
  variant = "public",
  isDark,
  active,
  pointerRef,
  onContextLost,
}: PrimaryHero3DSceneProps) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 0.48, 4.72], fov: 35 }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: isDark ? 1.06 : 1.08,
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
      {/* Môi trường phản sáng Studio Lightformer (bake 1 frame duy nhất, KHÔNG tải HDRI mạng ngoài) */}
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={2.2} position={[0, 5, 3]} scale={[8, 4, 1]} color="#FFFFFF" />
        <Lightformer form="ring" intensity={1.8} position={[-5, 2, 2]} scale={[4, 4, 1]} color="#00B0F0" />
        <Lightformer form="rect" intensity={1.2} position={[5, 1, -2]} scale={[5, 3, 1]} color="#D8D8D8" />
        <Lightformer form="circle" intensity={1.1} position={[0, -4, 2]} scale={[6, 6, 1]} color="#BAE6FD" />
      </Environment>

      {/* Hệ ánh sáng 3 điểm Studio (Warm Key + Cool #00B0F0 Rim + Silver Bounce) */}
      <ambientLight intensity={isDark ? 0.55 : 0.72} />
      <directionalLight position={[4.5, 6.2, 4.5]} intensity={isDark ? 1.15 : 1.35} color="#FFFBF0" />
      <pointLight position={[-4.5, 2.4, 3.2]} intensity={isDark ? 1.15 : 0.9} color="#00B0F0" />
      <pointLight position={[3.2, -1.6, -3.4]} intensity={isDark ? 0.85 : 0.65} color="#D8D8D8" />

      <LearningStudioDiorama variant={variant} isDark={isDark} pointerRef={pointerRef} />

      {/* Bóng tiếp đất mềm bake lại khi đổi Sáng/Tối (0ms cost per frame) */}
      <ContactShadows
        key={isDark ? "shadows-dark" : "shadows-light"}
        position={[0, -0.78, 0]}
        opacity={isDark ? 0.42 : 0.24}
        scale={6.0}
        blur={2.4}
        far={2.6}
        frames={1}
        resolution={256}
        color={isDark ? "#020617" : "#0B385C"}
      />
    </Canvas>
  );
}
