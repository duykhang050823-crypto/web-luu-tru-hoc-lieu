import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";

interface PrimaryHero3DSceneProps {
  variant?: "public" | "workspace";
  isDark: boolean;
  active: boolean;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  onContextLost: () => void;
}

/** Tạo hình ngôi sao 5 cánh bo tròn dạng ExtrudeGeometry (rất nhẹ, < 400 tam giác) */
function createStarGeometry() {
  const shape = new THREE.Shape();
  const outerR = 0.42;
  const innerR = 0.2;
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
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.045,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function LearningCluster({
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
  const cubeRef = useRef<THREE.Group>(null);
  const sphereRef = useRef<THREE.Mesh>(null);
  const pyramidRef = useRef<THREE.Mesh>(null);
  const bulbRef = useRef<THREE.Group>(null);

  const starGeo = useMemo(() => createStarGeometry(), []);

  useEffect(() => {
    return () => {
      starGeo.dispose();
    };
  }, [starGeo]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    // Nghiêng nhẹ toàn cụm theo con trỏ chuột (lerp mượt, không chóng mặt)
    if (rootRef.current) {
      const targetY = pointerRef.current.x * 0.28 + Math.sin(t * 0.45) * 0.08;
      const targetX = -pointerRef.current.y * 0.16 + 0.16;
      rootRef.current.rotation.y = THREE.MathUtils.lerp(rootRef.current.rotation.y, targetY, 5 * dt);
      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, targetX, 5 * dt);
    }

    // Chuyển động sóng sin chậm rãi cho từng khối học cụ
    if (bookRef.current) {
      bookRef.current.position.y = -0.34 + Math.sin(t * 1.15) * 0.07;
      bookRef.current.rotation.z = Math.sin(t * 0.8) * 0.03;
    }
    if (starRef.current) {
      starRef.current.position.y = 0.84 + Math.sin(t * 1.6 + 0.8) * 0.1;
      starRef.current.rotation.y = t * 0.65;
      starRef.current.rotation.z = Math.sin(t * 1.2) * 0.12;
    }
    if (cubeRef.current) {
      cubeRef.current.position.y = 0.26 + Math.sin(t * 1.3 + 1.5) * 0.11;
      cubeRef.current.rotation.x = t * 0.32;
      cubeRef.current.rotation.y = t * 0.42;
    }
    if (sphereRef.current) {
      sphereRef.current.position.y = 0.42 + Math.sin(t * 1.4 + 2.7) * 0.09;
    }
    if (pyramidRef.current) {
      pyramidRef.current.position.y = -0.38 + Math.sin(t * 1.25 + 4.1) * 0.08;
      pyramidRef.current.rotation.y = -t * 0.45;
    }
    if (bulbRef.current) {
      bulbRef.current.position.y = 0.56 + Math.sin(t * 1.5 + 3.4) * 0.09;
      bulbRef.current.rotation.z = Math.sin(t * 1.1) * 0.12;
    }
  });

  const scale = variant === "workspace" ? 0.88 : 1.04;
  const pageColor = isDark ? "#E2E8F0" : "#F8FAFC";
  const coverColor = isDark ? "#00B0F0" : "#0077B6";
  const spineColor = isDark ? "#0077B6" : "#005F92";

  return (
    <group ref={rootRef} scale={scale} position={[0, -0.05, 0]}>
      {/* 1. QUYỂN SÁCH GIÁO KHOA TIỂU HỌC MỞ 3D (Lam – Xám bạc – Trắng sứ PBR) */}
      <group ref={bookRef} position={[0, -0.34, 0]}>
        {/* Gáy sách */}
        <RoundedBox args={[0.24, 0.14, 1.48]} radius={0.05} smoothness={2} position={[0, -0.04, 0]}>
          <meshStandardMaterial color={spineColor} roughness={0.58} metalness={0.1} />
        </RoundedBox>
        {/* Bìa trái */}
        <group position={[-0.78, 0.04, 0]} rotation={[0, 0, -0.18]}>
          <RoundedBox args={[1.48, 0.1, 1.48]} radius={0.04} smoothness={2}>
            <meshStandardMaterial color={coverColor} roughness={0.54} metalness={0.08} />
          </RoundedBox>
          {/* Khối trang trái */}
          <RoundedBox args={[1.34, 0.14, 1.34]} radius={0.04} smoothness={2} position={[0.04, 0.1, 0]}>
            <meshStandardMaterial color={pageColor} roughness={0.66} metalness={0.04} />
          </RoundedBox>
          {/* Vạch màu trang sách (lam sáng #00B0F0 + xám bạc #D8D8D8) */}
          <RoundedBox args={[0.76, 0.03, 0.12]} radius={0.015} smoothness={1} position={[-0.08, 0.18, -0.32]}>
            <meshStandardMaterial color="#00B0F0" roughness={0.52} metalness={0.06} />
          </RoundedBox>
          <RoundedBox args={[0.92, 0.025, 0.08]} radius={0.01} smoothness={1} position={[0, 0.18, -0.06]}>
            <meshStandardMaterial color="#D8D8D8" roughness={0.62} metalness={0.04} />
          </RoundedBox>
          <RoundedBox args={[0.84, 0.025, 0.08]} radius={0.01} smoothness={1} position={[-0.04, 0.18, 0.16]}>
            <meshStandardMaterial color="#D8D8D8" roughness={0.62} metalness={0.04} />
          </RoundedBox>
        </group>

        {/* Bìa phải */}
        <group position={[0.78, 0.04, 0]} rotation={[0, 0, 0.18]}>
          <RoundedBox args={[1.48, 0.1, 1.48]} radius={0.04} smoothness={2}>
            <meshStandardMaterial color={coverColor} roughness={0.54} metalness={0.08} />
          </RoundedBox>
          {/* Khối trang phải */}
          <RoundedBox args={[1.34, 0.14, 1.34]} radius={0.04} smoothness={2} position={[-0.04, 0.1, 0]}>
            <meshStandardMaterial color={pageColor} roughness={0.66} metalness={0.04} />
          </RoundedBox>
          {/* Ô minh họa màu xanh lam dịu trên trang phải */}
          <RoundedBox args={[0.72, 0.03, 0.44]} radius={0.015} smoothness={1} position={[0.02, 0.18, -0.14]}>
            <meshStandardMaterial color="#BAE6FD" roughness={0.56} metalness={0.05} />
          </RoundedBox>
          <RoundedBox args={[0.88, 0.025, 0.08]} radius={0.01} smoothness={1} position={[0.02, 0.18, 0.28]}>
            <meshStandardMaterial color="#D8D8D8" roughness={0.62} metalness={0.04} />
          </RoundedBox>
        </group>

        {/* Ruy-băng đánh dấu trang vàng hổ phách (đồng bộ dải ruy-băng logo) */}
        <RoundedBox args={[0.14, 0.04, 0.56]} radius={0.015} smoothness={1} position={[0.12, 0.08, 0.62]} rotation={[0.25, 0, 0]}>
          <meshStandardMaterial color="#F59E0B" roughness={0.48} metalness={0.08} />
        </RoundedBox>
      </group>

      {/* 2. NGÔI SAO TRI THỨC VÀNG ẤM (điểm nhấn tiết chế) */}
      <mesh ref={starRef} geometry={starGeo} position={[0, 0.84, 0.08]}>
        <meshStandardMaterial
          color="#FBBF24"
          emissive="#F59E0B"
          emissiveIntensity={isDark ? 0.35 : 0.14}
          roughness={0.42}
          metalness={0.12}
        />
      </mesh>

      {/* 3. KHỐI LẬP PHƯƠNG TOÁN TIỂU HỌC BO TRÒN (Lam sáng #00B0F0) */}
      <group ref={cubeRef} position={[-1.62, 0.26, 0.22]}>
        <RoundedBox args={[0.56, 0.56, 0.56]} radius={0.12} smoothness={3}>
          <meshStandardMaterial color="#00B0F0" roughness={0.48} metalness={0.1} />
        </RoundedBox>
      </group>

      {/* 4. KHỐI CẦU XÁM BẠC SÁNG (#D8D8D8) */}
      <mesh ref={sphereRef} position={[1.64, 0.42, -0.05]}>
        <sphereGeometry args={[0.34, 24, 24]} />
        <meshStandardMaterial color="#D8D8D8" roughness={0.44} metalness={0.16} />
      </mesh>

      {/* 5. KHỐI CHÓP TAM GIÁC / HÌNH HỌC (Xanh lam dịu #38BDF8) */}
      <mesh ref={pyramidRef} position={[1.45, -0.38, 0.58]} rotation={[0.2, 0.5, -0.18]}>
        <coneGeometry args={[0.32, 0.56, 4]} />
        <meshStandardMaterial color="#38BDF8" roughness={0.5} metalness={0.08} />
      </mesh>

      {/* 6. BÓNG ĐÈN Ý TƯỞNG NHỎ BÊN TRÁI TRÊN (Trắng sứ – vàng ấm + đui xám bạc) */}
      <group ref={bulbRef} position={[-1.12, 0.72, -0.45]}>
        <mesh position={[0, 0.1, 0]}>
          <sphereGeometry args={[0.24, 20, 20]} />
          <meshStandardMaterial
            color="#FDE68A"
            emissive="#F59E0B"
            emissiveIntensity={isDark ? 0.48 : 0.2}
            roughness={0.38}
            metalness={0.06}
          />
        </mesh>
        <mesh position={[0, -0.14, 0]}>
          <cylinderGeometry args={[0.11, 0.09, 0.14, 14]} />
          <meshStandardMaterial color="#D8D8D8" roughness={0.42} metalness={0.22} />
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
      camera={{ position: [0, 0.55, 4.7], fov: 36 }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      }}
      onCreated={({ gl }) => {
        const canvas = gl.domElement;
        const handleLost = (e: Event) => {
          e.preventDefault();
          onContextLost();
        };
        canvas.addEventListener("webglcontextlost", handleLost, false);
      }}
      className="size-full"
    >
      {/* Ánh sáng studio 3 điểm tông lam – trắng sứ – xám bạc */}
      <ambientLight intensity={isDark ? 0.75 : 0.94} />
      <directionalLight position={[4.5, 6, 4.5]} intensity={isDark ? 1.25 : 1.45} color="#F8FAFC" />
      <pointLight position={[-4.5, 2.2, 3]} intensity={isDark ? 1.05 : 0.85} color="#00B0F0" />
      <pointLight position={[2.8, -1.8, -3.5]} intensity={isDark ? 0.85 : 0.6} color="#D8D8D8" />

      <LearningCluster variant={variant} isDark={isDark} pointerRef={pointerRef} />
    </Canvas>
  );
}
