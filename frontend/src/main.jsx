import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { MotionConfig } from "motion/react";
import "@fontsource-variable/archivo/wdth.css";
import "./style.css";
import App from "./App.jsx";

function Root() {
  return (
    <MotionConfig reducedMotion="never" transition={{ duration: 0.55, ease: [0.2, 0.8, 0.2, 1] }}>
      <BrowserRouter basename={import.meta.env.BASE_URL}><App /></BrowserRouter>
    </MotionConfig>
  );
}

createRoot(document.getElementById("root")).render(<Root />);
