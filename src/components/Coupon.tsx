import type { LayoutTile } from "../types";
import { couponMetrics } from "../layout/couponLayout";

interface CouponProps {
  id: string;
  name: string;
  layout: LayoutTile | null;
  active: boolean;
  winner: boolean;
  previousWinner: boolean;
}

export function Coupon({
  id,
  name,
  layout,
  active,
  winner,
  previousWinner,
}: CouponProps) {
  const metrics = couponMetrics(name);

  return (
    <div
      className={`coupon${active ? " is-active" : ""}${winner ? " is-winner" : ""}${previousWinner ? " is-previous-winner" : ""}`}
      data-id={id}
      style={
        layout
          ? {
              width: metrics.width,
              height: metrics.height,
              fontSize: metrics.fontSize,
              transform: `translate3d(${layout.x}px, ${layout.y}px, 0) scale(${layout.scale})`,
            }
          : {
              width: metrics.width,
              height: metrics.height,
              fontSize: metrics.fontSize,
              transform: "translate3d(-9999px, -9999px, 0) scale(1)",
              visibility: "hidden",
            }
      }
    >
      <span className="coupon__name">{name}</span>
      {previousWinner && (
        <>
          <span className="coupon__badge" aria-hidden="true">
            ★
          </span>
          <span className="sr-only">Previously selected</span>
        </>
      )}
    </div>
  );
}