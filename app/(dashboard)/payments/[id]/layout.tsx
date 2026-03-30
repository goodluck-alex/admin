import { PaymentSubNav } from "./PaymentSubNav";

export default function PaymentIdLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <PaymentSubNav />
      {children}
    </div>
  );
}
