import React from "react";
/** Animate content inside this boundary so fixed overlays keep their viewport. */
export const CoreScreenTransition: React.FC<{
  children?: React.ReactNode; reducedMotion?: boolean; className?: string; enabled?: boolean;
}> = ({ children, reducedMotion, className = "", enabled = true }) => {
  return <div className={`${enabled ? "core-screen-transition" : ""} ${className}`} data-screen-motion={reducedMotion ? "reduced" : "slide"}>{children}</div>;
};
