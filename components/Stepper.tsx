type Props = {
  value: React.ReactNode;
  onDec: () => void;
  onInc: () => void;
  decLabel?: string;
  incLabel?: string;
  variant?: "solid" | "plain";
  small?: boolean;
};

export default function Stepper({ value, onDec, onInc, decLabel = "Remove one", incLabel = "Add one", variant = "plain", small }: Props) {
  return (
    <div className={`stepper stepper--${variant}${small ? " stepper--sm" : ""}`}>
      <button type="button" className="step" onClick={onDec} aria-label={decLabel}>−</button>
      <span className="stepper-val">{value}</span>
      <button type="button" className="step" onClick={onInc} aria-label={incLabel}>+</button>
    </div>
  );
}
