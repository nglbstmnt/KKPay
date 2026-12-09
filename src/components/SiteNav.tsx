"use client";

import { useState } from "react";
import { Logo } from "./Logo";

const links = [
  { href: "#paano", label: "Paano" },
  { href: "#bakit", label: "Bakit KKPay" },
  { href: "#hatian", label: "Hatian na", className: "nav-cta" },
];

/** Responsive site navigation with a collapsible menu on small screens. */
export function SiteNav() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav className={`site-nav${isOpen ? " is-open" : ""}`} aria-label="Main">
      <Logo />
      <button
        className="nav-toggle"
        type="button"
        aria-label={isOpen ? "Isara ang menu" : "Buksan ang menu"}
        aria-expanded={isOpen}
        aria-controls="primary-navigation"
        onClick={() => setIsOpen((open) => !open)}
      >
        <span />
        <span />
        <span />
      </button>
      <div className="nav-links" id="primary-navigation">
        {links.map((link) => (
          <a
            key={link.href}
            className={link.className}
            href={link.href}
            onClick={() => setIsOpen(false)}
          >
            {link.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
