import { useTheme } from "next-themes";
import { Toaster as Sonner, toast } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ toastOptions, ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      toastOptions={{
        ...toastOptions,
        classNames: {
          toast:
            "group toast pointer-events-none !py-1.5 !px-3 !text-xs !max-w-[280px] opacity-95 group-[.toaster]:bg-[#1c130d]/95 group-[.toaster]:text-amber-100 group-[.toaster]:border-2 group-[.toaster]:border-[#8b5a2b] group-[.toaster]:shadow-lg",
          description: "group-[.toast]:text-amber-200/80 !text-[11px]",
          actionButton: "pointer-events-auto group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton: "pointer-events-auto group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
          ...toastOptions?.classNames,
        },
      }}
      {...props}
    />
  );
};

export { Toaster, toast };
