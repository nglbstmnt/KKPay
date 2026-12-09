import { hatiMarkPath } from "@/lib/brand";

/**
 * The Hati twins mark: two halves of one coin, side-eyeing each other.
 * Renders a decorative image unless `label` is given. Used in the logo and the about section.
 */
export function HatiMark({ size = 40, label }: { size?: number; label?: string }) {
  return (
    <img src={hatiMarkPath} width={size} height={size} alt={label ?? ""} aria-hidden={label ? undefined : true} />
  );
}

/**
 * Full KKPay lockup: mark, "KK" and the tilted "Pay" sticker, linking to the splitter.
 * Used in the site header and footer.
 */
export function Logo() {
  return (
    <a className="logo" href="#hatian" aria-label="KKPay">
      <HatiMark />
      <span className="logo-kk">KK</span>
      <span className="logo-pay">Pay</span>
    </a>
  );
}
