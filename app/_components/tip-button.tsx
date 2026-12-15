"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { TipMethod } from "../../lib/tipMethods";
import styles from "./tip-button.module.css";

export function useTipMethods(slug: string) {
  const [result, setResult] = useState<{ slug: string; methods: TipMethod[] } | null>(null);

  useEffect(() => {
    if (!slug) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      try {
        const response = await fetch("/api/tip-methods?artist=" + encodeURIComponent(slug), {
          signal, cache: "no-store"
        });
        if (!response.ok) throw new Error("Could not load tips");
        const { methods } = await response.json();
        if (!signal.aborted) setResult({ slug, methods });
      } catch {
        // Never guess a payment destination or block a song request.
        if (!signal.aborted) setResult({ slug, methods: [] });
      }
    }
    void load();
    return () => controller.abort();
  }, [slug]);

  return result?.slug === slug ? result.methods : [];
}

type Props = {
  methods: TipMethod[];
  label: string;
  onTip: () => void;
  inRequest?: boolean;
};

export default function TipButton({ methods, label, onTip, inRequest }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const className = inRequest ? styles.requestButton : "btn secondary";
  if (!methods.length) return null;

  if (methods.length === 1) {
    return (
      <a className={className} href={methods[0].url} target="_blank"
        rel="noopener noreferrer" onClick={onTip}>
        {label}
      </a>
    );
  }

  return (
    <>
      <button type="button" className={className} aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}>
        {label}
      </button>
      <dialog ref={dialog} aria-labelledby={titleId} className={styles.dialog}
        onClick={event => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}>
        <div className={styles.body}>
          <h2 id={titleId}>{label}</h2>
          <p>Choose a payment method</p>
          {methods.map(method => (
            <a className={styles.method} key={method.url} href={method.url}
              target="_blank" rel="noopener noreferrer"
              onClick={() => { dialog.current?.close(); onTip(); }}>
              <span>
                <strong>{method.label}</strong>
                <small>
                  {method.provider !== "Other" && !method.label.toLowerCase().includes(method.provider.toLowerCase())
                    ? method.provider + " · " : ""}
                  {new URL(method.url).hostname}
                </small>
              </span>
              <ArrowUpRight aria-hidden="true" size={22} />
            </a>
          ))}
          <button type="button" className={styles.cancel} onClick={() => dialog.current?.close()}>
            Cancel
          </button>
        </div>
      </dialog>
    </>
  );
}
