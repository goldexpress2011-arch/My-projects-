interface NavbarProps {
  name: string;
  onOpenContact: () => void;
}

export function Navbar({ name, onOpenContact }: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-[#FAFAFA]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
        <a
          href="#top"
          className="font-display text-base font-bold tracking-tight text-zinc-950 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 rounded-sm"
        >
          {name}
        </a>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600">
          <a
            href="#labs"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-zinc-950 hover:underline underline-offset-4 decoration-zinc-300"
          >
            Interactive Labs
          </a>
          <a
            href="#work"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-zinc-950 hover:underline underline-offset-4 decoration-zinc-300"
          >
            Case Studies
          </a>
          <a
            href="#notes"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-zinc-950 hover:underline underline-offset-4 decoration-zinc-300"
          >
            Engineering Notes
          </a>
          <a
            href="#resume"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-zinc-950 hover:underline underline-offset-4 decoration-zinc-300"
          >
            Resume
          </a>
        </nav>

        <button
          type="button"
          onClick={onOpenContact}
          className="shrink-0 whitespace-nowrap rounded-lg bg-zinc-950 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
        >
          Contact
        </button>
      </div>
    </header>
  );
}
