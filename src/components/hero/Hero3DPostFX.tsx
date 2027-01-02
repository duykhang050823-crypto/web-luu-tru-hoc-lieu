import * as THREE from "three";
import { Bloom, EffectComposer, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";

interface Hero3DPostFXProps {
  isDark: boolean;
}

/**
 * Hậu kỳ Studio tinh tế theo threejs-cinematic-post:
 * - Tách lazy chunk riêng -> Mobile (<768px) & reduced-motion KHÔNG tải bundle postprocessing
 * - Selective Bloom chỉ kích hoạt trên lõi dây tóc bóng đèn / ngôi sao emissive (> 1.08),
 *   TUYỆT ĐỐI không làm cháy trắng trang sách hay mờ chữ
 * - ToneMapping ACES_FILMIC đồng bộ (renderer đã tắt toneMapping khi EffectComposer hoạt động)
 */
export default function Hero3DPostFX({ isDark }: Hero3DPostFXProps) {
  return (
    <EffectComposer multisampling={2} frameBufferType={THREE.HalfFloatType}>
      <Bloom mipmapBlur luminanceThreshold={1.08} intensity={isDark ? 0.36 : 0.28} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}
