import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import styles from "./Banners.module.css";

type Banner = {
  file: string;
  pt: string;
  en: string;
  href?: `https://${string}`;
};

// Para ativar o link de uma campanha, adicione href ao item correspondente.
const banners: Banner[] = [
  {
    file: "EDU",
    pt: "AnalitCalc EDU. Aprenda no seu ritmo. Veja aulas de Química Analítica e pratique com correção imediata.",
    en: "AnalitCalc EDU. Learn at your pace. Watch analytical chemistry lessons and practice with instant feedback.",
  },
  {
    file: "Simulador",
    pt: "AnalitCalc. Simule titulações gota a gota. Altere as concentrações e veja como a curva de titulação muda a cada adição.",
    en: "AnalitCalc. Simulate titrations drop by drop. Change concentrations and see how each addition shapes the titration curve.",
  },
  {
    file: "EXP",
    pt: "AnalitCalc EXP. Da bancada ao relatório. Registre leituras, compare réplicas e gere seu relatório de titulação em PDF.",
    en: "AnalitCalc EXP. From lab to report. Record readings, compare replicates and export your titration report as a PDF.",
  },
];

export default function Banners() {
  const en = useLanguage().language === "en";
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [hover, setHover] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const region = useRef<HTMLElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const running = visible && !paused && !hover && !focused;
  function move(step: number) {
    setCurrent(i => (i + step + banners.length) % banners.length);
  }

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(region.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => move(1), 7000);
    return () => window.clearTimeout(timer);
  }, [current, running]);

  return (
    <section ref={region} className={styles.carousel} aria-label={en ? "Highlights" : "Destaques"}
      onPointerEnter={e => setHover(e.pointerType === "mouse")}
      onPointerLeave={() => setHover(false)}
      onFocus={e => setFocused(e.target.matches(":focus-visible"))}
      onBlur={() => setFocused(false)}>
      <div className={styles.track} aria-live={running ? "off" : "polite"}
        onPointerDown={e => {
          swiped.current = false;
          start.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerCancel={() => { start.current = null; }}
        onPointerUp={e => {
          if (!start.current) return;
          const dx = e.clientX - start.current.x;
          const dy = e.clientY - start.current.y;
          start.current = null;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
            swiped.current = true;
            move(dx < 0 ? 1 : -1);
          }
        }}>
        {banners.map((banner, i) => {
          const path = "/banners/" + (en ? "en-" : "") + banner.file;
          const image = (
            <picture>
              <source media="(max-width: 900px)" srcSet={path + "-celular.webp"} />
              <img src={path + ".webp"} alt={en ? banner.en : banner.pt} draggable={false} />
            </picture>
          );
          return (
            <div key={banner.file} aria-hidden={current !== i} className={styles.slide}>
              {banner.href ? (
                <a href={banner.href} target="_blank" rel="noopener noreferrer" tabIndex={current === i ? 0 : -1}
                  onClick={e => { if (e.detail && swiped.current) e.preventDefault(); }}>
                  {image}
                </a>
              ) : image}
            </div>
          );
        })}
      </div>
      <div className={styles.controls}>
        <button type="button" aria-label={en ? "Previous" : "Anterior"} onClick={() => move(-1)}>‹</button>
        {banners.map(({file}, i) => (
          <button key={file} type="button" className={styles.dot} aria-label={file}
            aria-current={i === current} onClick={() => setCurrent(i)} />
        ))}
        <button type="button" aria-label={en ? "Next" : "Próximo"} onClick={() => move(1)}>›</button>
        <button type="button" onClick={() => setPaused(!paused)}
          aria-label={paused ? (en ? "Play" : "Retomar") : (en ? "Pause" : "Pausar")}>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
            <path d={paused ? "M2 1L11 6L2 11Z" : "M2 1h3v10H2zM7 1h3v10H7z"} />
          </svg>
        </button>
      </div>
    </section>
  );
}
