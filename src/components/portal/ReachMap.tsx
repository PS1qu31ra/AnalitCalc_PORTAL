

import {
  CSSProperties,
  useEffect,
  useState,
} from "react";

import WorldMap from "react-svg-worldmap";

import type {
  CountryContext,
  ISOCode,
} from "react-svg-worldmap";

import {
  TransformComponent,
  TransformWrapper,
} from "react-zoom-pan-pinch";

import type {
  Language,
} from "@/lib/i18n/translations";

import {
  HOME_COPY,
} from "@/lib/portal/home-copy";

import styles from "./HomePortal.module.css";


type CountryData = {
  country: ISOCode;
  value: number;
};


type ReachResponse = {
  ok: boolean;
  totalVisitors?: number;
  totalViews?: number;
  liveAvailable?: boolean;

  countries?: {
    country: string;
    value: number;
  }[];
};


export default function ReachMap({
  language,
}: {
  language: Language;
}) {
  const t =
    HOME_COPY[language];

  const [
    data,
    setData,
  ] =
    useState<CountryData[]>([]);

  const [
    loading,
    setLoading,
  ] =
    useState(true);


  const [totals, setTotals] = useState<{ visitors: number; views: number; live: boolean } | null>(null);

  useEffect(() => {
    let active =
      true;


    async function load() {
      try {
        const response =
          await fetch(
            "/api/analytics/reach",
            {
              cache: "no-store",
            }
          );


        const result =
          (await response.json()) as ReachResponse;


        if (
          active &&
          result.ok &&
          result.countries
        ) {
          const countries =
            result.countries
              .filter(
                (item) =>
                  item.country.length === 2
              )
              .map(
                (item) => ({
                  country:
                    item.country
                      .toLowerCase() as ISOCode,

                  value:
                    Number(item.value),
                })
              );


          setData(countries);
          setTotals({ visitors: result.totalVisitors ?? 0, views: result.totalViews ?? 0, live: result.liveAvailable === true });
        }
      } catch {
        if (active) {
          setData([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }


    load();
    const interval = window.setInterval(load, 300000);


    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);





  function styleFunction({
    countryValue,
  }: CountryContext):
    CSSProperties {
    const reached =
      countryValue !==
      undefined;


    return {
      fill:
        reached
          ? "#b11218"
          : "#d4d4d4",

      fillOpacity: 1,

      stroke: "#ffffff",

      strokeWidth: 0.7,

      strokeOpacity: 1,

      cursor:
        reached
          ? "pointer"
          : "grab",

      transition:
        "fill 160ms ease",
    };
  }


  return (
    <div
      className={
        styles.mapCard
      }
    >
      <div
        className={
          styles.mapHeader
        }
      >
        <div
          className={
            styles.mapStats
          }
        >
          <div
            className={
              styles.mapStat
            }
          >
            <strong>
              {totals ? data.length : "—"}
            </strong>

            <span>
              {t.countries}
            </span>
          </div>


          <div
            className={
              styles.mapStat
            }
          >
            <strong>
            {totals?.visitors ?? "—"}
            </strong>

            <span>
              {language === "pt-BR" ? "Visitantes (soma das fontes)" : "Visitors (sum of sources)"}
            </span>
          </div>
          <div className={styles.mapStat}>
            <strong>{totals?.views ?? "—"}</strong>
            <span>{language === "pt-BR" ? "Visualizações" : "Views"}</span>
          </div>
        </div>


        <div
          className={
            styles.mapLegend
          }
        >
          <span>
            <i
              className={
                styles.legendReached
              }
            />

            {language === "pt-BR"
              ? "Com acessos"
              : "Reached"}
          </span>

          <span>
            <i
              className={
                styles.legendPending
              }
            />

            {language === "pt-BR"
              ? "Sem registro"
              : "No records"}
          </span>
        </div>
      </div>


      <p className={styles.mapStatus}>{language === "pt-BR" ? "Histórico da Titulometria (12/11–11/12/2026) + Portal (desde 11/12/2026). Visitantes não deduplicados entre fontes." : "Titrimetry history (Nov 12–Dec 11, 2026) + Portal (since Dec 11, 2026). Visitors not deduplicated across sources."}</p>
      {totals && !totals.live && <p className={styles.mapStatus}>{language === "pt-BR" ? "Analytics temporariamente indisponível; exibindo histórico." : "Analytics temporarily unavailable; showing history."}</p>}
      <TransformWrapper
        initialScale={1}
        minScale={1}
        maxScale={6}
        centerOnInit
        centerZoomedOut
        wheel={{
          step: 0.12,
        }}
        pinch={{
          step: 5,
        }}
        doubleClick={{
          step: 0.8,
        }}
      >
        {({
          zoomIn,
          zoomOut,
          resetTransform,
        }) => (
          <div
            className={
              styles.mapViewer
            }
          >
            <div
              className={
                styles.mapControls
              }
            >
              <button
                type="button"
                onClick={() =>
                  zoomIn()
                }
                aria-label={
                  language === "pt-BR"
                    ? "Aumentar zoom"
                    : "Zoom in"
                }
              >
                +
              </button>

              <button
                type="button"
                onClick={() =>
                  zoomOut()
                }
                aria-label={
                  language === "pt-BR"
                    ? "Diminuir zoom"
                    : "Zoom out"
                }
              >
                −
              </button>

              <button
                type="button"
                onClick={() =>
                  resetTransform()
                }
                aria-label={
                  language === "pt-BR"
                    ? "Redefinir mapa"
                    : "Reset map"
                }
              >
                ⟳
              </button>
            </div>


            <TransformComponent
              wrapperClass={
                styles.mapZoomWrapper
              }
              contentClass={
                styles.mapZoomContent
              }
            >
              <div
                className={
                  styles.mapWorld
                }
              >
                <WorldMap
                  data={data}

                  size="xxl"

                  color="#b11218"

                  backgroundColor="transparent"

                  borderColor="#ffffff"

                  frame={false}

                  title=""

                  styleFunction={
                    styleFunction
                  }

                  valueSuffix={
                    language === "pt-BR"
                      ? " visitantes"
                      : " visitors"
                  }

                  tooltipTextFunction={(context) => context.countryName}
                />
              </div>
            </TransformComponent>


            <div
              className={
                styles.mapHint
              }
            >
              {language === "pt-BR"
                ? "Role para ampliar · arraste para explorar · use pinça no celular"
                : "Scroll to zoom · drag to explore · pinch on mobile"}
            </div>
          </div>
        )}
      </TransformWrapper>


      {!loading &&
        data.length === 0 && (
          <div
            className={
              styles.mapEmpty
            }
          >
            <span>
              ◎
            </span>

            <div>
              <strong>
                {language === "pt-BR"
                  ? "Mapa aguardando os primeiros registros"
                  : "Map waiting for the first records"}
              </strong>

              <p>
                {language === "pt-BR"
                  ? "Os países alcançados serão destacados em vermelho conforme os acessos forem registrados."
                  : "Reached countries will be highlighted in red as accesses are recorded."}
              </p>
            </div>
          </div>
        )}


      {loading && (
        <p
          className={
            styles.mapStatus
          }
        >
          {t.loading}
        </p>
      )}
    </div>
  );
}