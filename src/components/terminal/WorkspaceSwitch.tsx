"use client";

import dynamic from "next/dynamic";
import { Loading } from "./ui";

const Fallback = () => <Loading label="Loading workspace" />;
const Probability = dynamic(() => import("./ProbabilityWorkspace"), { ssr: false, loading: Fallback });
const Liquidity = dynamic(() => import("./LiquidityWorkspace"), { ssr: false, loading: Fallback });
const Contagion = dynamic(() => import("./ContagionWorkspace"), { ssr: false, loading: Fallback });
const Portfolio = dynamic(() => import("./PortfolioWorkspace"), { ssr: false, loading: Fallback });
const Optimization = dynamic(() => import("./OptimizationWorkspace"), { ssr: false, loading: Fallback });
const Market = dynamic(() => import("./MarketWorkspace"), { ssr: false, loading: Fallback });
const Research = dynamic(() => import("./ResearchWorkspace"), { ssr: false, loading: Fallback });
const Settings = dynamic(() => import("./SettingsWorkspace"), { ssr: false, loading: Fallback });

export function WorkspaceSwitch({ slug }: { slug: string }) {
  switch (slug) {
    case "probability":
      return <Probability />;
    case "liquidity":
      return <Liquidity />;
    case "contagion":
      return <Contagion />;
    case "portfolio":
      return <Portfolio />;
    case "optimization":
      return <Optimization />;
    case "market":
      return <Market />;
    case "workspace":
      return <Research />;
    case "settings":
      return <Settings />;
    default:
      return null;
  }
}
