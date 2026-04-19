"use client";

import { useEffect, useState } from "react";
import { Flower, Moon, ShieldCheck, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { LoginForm } from "@/components/login-form";

export default function LoginPage() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDarkMode = resolvedTheme === "dark";

  const handleThemeToggle = () => {
    const newTheme = isDarkMode ? "light" : "dark";
    setTheme(newTheme);
  };

  return (
    <div 
      className="relative flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10"
      style={{
        backgroundImage: "url(/valora.svg)",
        backgroundSize: "cover",
        backgroundPosition: "right",
        backgroundAttachment: "fixed",
      }}
    >
      <div className="absolute right-6 top-6 md:right-10 md:top-10">
        <Button
          variant="outline"
          size="icon"
          onClick={handleThemeToggle}
          aria-label="Alternar tema"
        >
          {mounted ? (isDarkMode ? <Sun /> : <Moon />) : <Moon />}
        </Button>
      </div>

      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex items-center gap-2 self-center font-medium">
          <div className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Flower className="size-4" />
          </div>
          Valora
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
