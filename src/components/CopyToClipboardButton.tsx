import { useState } from "react";
import { Copy, Check } from "lucide-react";
import { IconSwap, LabelSwap } from "@/components/ui/icon-swap";
import { cn } from "@/lib/utils";
import { copyToClipboard } from "@/lib/clipboard";
import { Densities } from "@/types/density";
import { cva } from "class-variance-authority";
import { controlSize } from "@/components/ui/density-scale";
import { useDensity } from "@/contexts/density-context";
import type React from "react";

const copyIconVariant = cva("", {
  variants: {
    density: {
      Small: "size-3",
      Medium: "size-4",
      Large: "size-5",
    },
  },
  defaultVariants: {
    density: "Medium",
  },
});

// Ring-based like every other control here, with an offset so it reads on the primary fill the
// button takes after a copy (the ring colour alone is that fill).
const focusRing =
  "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const copyButtonSizeVariant = cva(
  `rounded bg-transparent hover:bg-accent cursor-pointer flex items-center justify-center ${focusRing}`,
  {
    variants: {
      density: {
        Small: controlSize.Small,
        Medium: controlSize.Medium,
        Large: controlSize.Large,
      },
    },
    defaultVariants: {
      density: "Medium",
    },
  },
);

export interface CopyToClipboardButtonProps {
  textToCopy?: string;
  label?: string;
  "aria-label"?: string;
  density?: Densities;
  className?: string;
}

export const CopyToClipboardButton: React.FC<CopyToClipboardButtonProps> = ({
  textToCopy = "",
  label = "",
  "aria-label": ariaLabel,
  density,
  className,
}) => {
  const [copied, setCopied] = useState(false);
  const contextDensity = useDensity();
  const effectiveDensity = density ?? contextDensity;

  const handleCopy = async () => {
    try {
      await copyToClipboard(textToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Copy failed:", err);
    }
  };

  const isIconOnly = !label;

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={ariaLabel || "Copy to clipboard"}
      className={cn(
        isIconOnly
          ? cn(
              copyButtonSizeVariant({ density: effectiveDensity }),
              !copied && "text-muted-foreground hover:text-foreground",
              copied &&
                "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground",
            )
          : `flex items-center gap-1 px-3 py-2 rounded-lg transition-all duration-200 ease-in-out cursor-pointer hover:bg-accent hover:shadow-sm border-0 ${focusRing}`,
        !isIconOnly &&
          (copied
            ? "bg-primary text-primary-foreground"
            : "bg-transparent text-muted-foreground hover:text-foreground"),
        className,
      )}
    >
      <IconSwap
        state={copied ? "done" : "copy"}
        states={{
          copy: <Copy className={copyIconVariant({ density: effectiveDensity })} />,
          done: <Check className={copyIconVariant({ density: effectiveDensity })} />,
        }}
      />
      {label && (
        <LabelSwap
          className="text-small-label"
          state={copied ? "done" : "copy"}
          labels={{ copy: label, done: "Copied!" }}
        />
      )}
    </button>
  );
};

export default CopyToClipboardButton;
