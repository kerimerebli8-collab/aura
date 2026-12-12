import { useId } from "react";
import type { CSSProperties } from "react";

/** Gooey triangle loader shown while AURA reads a reply aloud. */
export function SpeakingLoader({ size = 0.9 }: { size?: number }) {
  const maskId = `nexa-loader-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  return (
    <span className="nexa-loader" style={{ "--size": size } as CSSProperties}>
      <svg width="100" height="100" viewBox="0 0 100 100" aria-hidden="true">
        <defs>
          <mask id={maskId}>
            <polygon points="0,0 100,0 100,100 0,100" fill="black" />
            <polygon points="25,25 75,25 50,75" fill="white" />
            <polygon points="50,25 75,75 25,75" fill="white" />
            <polygon points="35,35 65,35 50,65" fill="white" />
            <polygon points="35,35 65,35 50,65" fill="white" />
            <polygon points="35,35 65,35 50,65" fill="white" />
            <polygon points="35,35 65,35 50,65" fill="white" />
          </mask>
        </defs>
      </svg>
      <span
        className="box"
        style={{ mask: `url(#${maskId})`, WebkitMask: `url(#${maskId})` } as CSSProperties}
      />
    </span>
  );
}
