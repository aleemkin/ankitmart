import { LottieArt, type LottieName } from "@/components/lottie-art.tsx";

/**
 * Wide screens: one of the two cards stacked beside the banners, filled by an animation drawn at
 * the card's own size (276 × 199). The animation never adds height, so the card stays exactly
 * half the banner's height.
 */
export function SideCard({ art }: { art: LottieName }) {
  return (
    <div aria-hidden className="relative overflow-hidden rounded-[2rem] bg-card">
      <LottieArt name={art} className="absolute inset-0 [&_svg]:size-full" />
    </div>
  );
}
