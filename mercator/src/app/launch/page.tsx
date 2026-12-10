import type { Metadata } from "next";
import { LaunchSimulator } from "@/components/LaunchSimulator";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Launch curve", description: `Simulate a ${site.launchpad}-style launch: whole supply in one concentrated-liquidity position.` };

export default function LaunchPage() {
  return (
    <div className="mx-auto max-w-[1280px] px-5 py-14 md:px-10">
      <p className="label">Instrument III</p>
      <h1 className="display mt-3 text-5xl font-light">Launch curve</h1>
      <p className="mt-4 max-w-3xl leading-relaxed text-[#cfc7b4]">
        A {site.launchpad} launch puts the whole supply into one locked liquidity position and lets the pool set the price. This simulator runs the
        concentrated-liquidity math of that position, so you can see what any sequence of buys and sells does before it happens on-chain.
      </p>

      <div className="mt-10">
        <LaunchSimulator />
      </div>

      <section className="mt-16 grid gap-10 border-t border-line pt-10 md:grid-cols-2">
        <div>
          <h2 className="display text-2xl">Method</h2>
          <div className="prose-m mt-4 text-sm">
            <p>
              Price <code>p</code> is quote per token. The position spans <code>[pa, pb]</code>, where <code>pa = starting FDV / supply</code> and{" "}
              <code>pb = range-end FDV / supply</code>. Its liquidity is <code>L = S / (1/√pa − 1/√pb)</code>, so at <code>p = pa</code> it holds exactly the
              supply <code>S</code> and no quote.
            </p>
            <p>
              A buy of <code>Δy</code> quote (after fee) moves <code>√p</code> to <code>√p + Δy/L</code> and pays out <code>L(1/√p − 1/√p′)</code> tokens. A
              sell of <code>Δx</code> tokens moves <code>1/√p</code> to <code>1/√p + Δx/L</code> and pays out <code>L(√p − √p′)</code> quote. Trades stop at the
              ends of the range.
            </p>
            <p>
              Buys needed to reach a valuation <code>F</code> are <code>L(√(F/S) − √p) / (1 − fee)</code>. With an open-ended range this is about{" "}
              <code>√F₀ (√F − √F₀)</code>: to multiply the starting valuation by 100 takes roughly 9 times the starting FDV in buys.
            </p>
          </div>
        </div>
        <div>
          <h2 className="display text-2xl">Assumptions</h2>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[#c9c3b2]">
            {[
              "Fees are charged on the input and held outside the position, as in Uniswap v3 and v4. They do not move the price.",
              "One position, no other liquidity. Real pools can gain liquidity from other providers, which lowers price impact.",
              "No hooks: if the pool's hook takes extra fees or changes swap behaviour, enter the effective fee instead.",
              "Continuous prices. On-chain prices move in ticks, so results differ from a real swap by a tiny rounding amount.",
              `Defaults are examples. ${site.launchpad}'s actual starting valuation, range and fee are set by ${site.launchpad}.`,
            ].map((t) => (
              <li key={t} className="flex gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 bg-brass" aria-hidden />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
