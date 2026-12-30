import { useEffect, useState } from "react";

/** Becomes true when something has been going on for more than four seconds. */
export default function useSlow(busy) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!busy) return setSlow(false);
    const timer = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(timer);
  }, [busy]);
  return slow;
}
