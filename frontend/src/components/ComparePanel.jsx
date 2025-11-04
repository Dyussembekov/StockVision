import { useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { getHistory } from "../api/stockService"
import Loader from "./Loader"
import ErrorBanner from "./ErrorBanner"
import Plot from "react-plotly.js"
import { fmtNumber, fmtPct } from "../utils/format"

function normalizeSeries(rows){
  if(!rows?.length) return []
  const base = rows[0]?.close || 1
  return rows.map(r => (r.close/base)*100)
}

export default function ComparePanel(){
  const [symbols, setSymbols] = useState("AAPL,TSLA,NVDA")
  const symArr = useMemo(() =>
    symbols.split(",").map(s => s.trim().toUpperCase()).filter(Boolean).slice(0,6),
    [symbols]
  )

  const { data, isLoading, error } = useQuery({
    queryKey: ["compare", symArr],
    queryFn: async () => {
      const res = await Promise.allSettled(symArr.map(s => getHistory(s, { range:"1y", interval:"1d" })))
      return res
        .map((r,i) => r.status === "fulfilled" ? { symbol: symArr[i], payload: r.value } : null)
        .filter(Boolean)
    },
    enabled: symArr.length>0
  })

  const traces = useMemo(() => {
    if(!data?.length) return []
    const dates = data[0].payload.data.map(d => d.date)
    return data.map(entry => ({
      x: dates,
      y: normalizeSeries(entry.payload.data),
      type: "scatter", mode: "lines",
      name: entry.symbol
    }))
  }, [data])

  const perf = useMemo(() => {
    if(!data?.length) return []
    return data.map(entry => {
      const ds = entry.payload.data
      const start = ds[0]?.close ?? 0
      const end = ds[ds.length-1]?.close ?? 0
      const ret = start ? (end/start - 1) : 0
      return { symbol: entry.symbol, start, end, ret }
    })
  }, [data])

  return (
    <div className="rounded-2xl border border-border bg-card/60 backdrop-blur p-4 shadow-soft">
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <input
            className="flex-1 rounded-xl border border-border bg-zinc-900/60 px-3 py-2 text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-500 focus:ring-indigo-500"
            value={symbols}
            onChange={e=>setSymbols(e.target.value)}
            placeholder="AAPL,TSLA,AMZN"
          />
          <span className="rounded-full border border-border bg-zinc-900/50 px-3 py-1.5 text-xs text-indigo-300">
            Сравнение (1Y, нормировано к 100)
          </span>
        </div>

        {isLoading && <Loader text="Загружаем серии для сравнения..." />}
        {error && <ErrorBanner message="Ошибка загрузки сравнения" />}

        {!!traces.length && (
          <Plot
            data={traces}
            layout={{
              paper_bgcolor:"rgba(0,0,0,0)",
              plot_bgcolor:"rgba(0,0,0,0)",
              margin:{l:48,r:12,t:28,b:40},
              xaxis:{gridcolor:"#1f2430"},
              yaxis:{gridcolor:"#1f2430"},
              legend:{orientation:"h"}
            }}
            style={{ width:"100%", height:"420px" }}
            useResizeHandler
          />
        )}

        {!!perf.length && (
          <div className="flex flex-wrap items-center gap-2">
            {perf.map(p => (
              <span key={p.symbol} className="rounded-full border border-border bg-zinc-900/50 px-3 py-1.5 text-xs">
                {p.symbol}: {fmtPct(p.ret, 2)} ( {fmtNumber(p.start)} → {fmtNumber(p.end)} )
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
