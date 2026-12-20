import s from "../features/review/trace.module.css";
export const notice = "Independent concept · Synthetic data · Simulated AI";
export function Brand() {
  return (
    <span className={s.brand}>
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden>
        <path
          fill="currentColor"
          d="M1 10Q1 3 8 3H31Q31 10 24 10ZM4 19Q4 12 11 12H23Q23 19 16 19ZM10 29Q10 21 17 21H20Q20 29 13 29Z"
        />
      </svg>
      Trace
    </span>
  );
}
