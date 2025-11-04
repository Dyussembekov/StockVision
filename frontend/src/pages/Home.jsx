import { useEffect, useRef, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { getHealth, getHistory, getForecast } from "../api/stockService"
import SymbolInput from "../components/SymbolInput"
import ModelSelector from "../components/ModelSelector"
import ForecastToggles from "../components/ForecastToggles"
import Chart from "../components/Chart"
import Loader from "../components/Loader"
import ErrorBanner from "../components/ErrorBanner"
import Toolbar from "../components/Toolbar"
import ComparePanel from "../components/ComparePanel"
import ThemeToggle from "../components/ThemeToggle"

export default function Home(){
  const [symbol, setSymbol]   = useState("AAPL")
  const [range, setRange]     = useState("1y")
  const [interval, setInterval] = useState("1d")
  const [showForecast, setShowForecast] = useState(true)
  const [model, setModel]   = useState("arima")  // ARIMA по умолчанию, т.к. Prophet тяжёлый
  const [horizon, setHorizon] = useState(30)
  const [conf, setConf]     = useState(0.9)
  const [autoRefresh, setAutoRefresh] = useState(false)
  const plotGdRef = useRef(null)
  const healthQ = useQuery({
    queryKey: ["health"],
    queryFn: getHealth,
    staleTime: 60_000
  })

  const historyQ = useQuery({
    queryKey: ["history", symbol, range, interval],
    queryFn: () => getHistory(symbol, { range, interval }),
    refetchInterval: autoRefresh ? 5*60_000 : false,
    retry: (failureCount, error) => {
      const status = error?.response?.status
      return status !== 404 && failureCount < 2
    },
    onError: (error) => {
      if (error?.response?.status === 404 && range !== "1y") {
        setRange("1y")
      }
    }
  })

  const forecastQ = useQuery({
    queryKey: ["forecast", symbol, model, horizon, conf, range, interval],
    queryFn: () => getForecast(symbol, { model, h: horizon, conf, range, interval }),
    enabled: showForecast && !historyQ.isError,
    refetchInterval: autoRefresh ? 5*60_000 : false
  })

  useEffect(() => {
    const status = forecastQ.error?.response?.status
    if (forecastQ.isError && status === 501 && model !== "arima") {
      setModel("arima")
    }
  }, [forecastQ.isError, forecastQ.error, model])

  const onSavePng = async () => {
    if(!plotGdRef.current) return
    if(window.Plotly?.toImage){
      const uri = await window.Plotly.toImage(plotGdRef.current, { format:"png", width: 1280, height: 720 })
      const a = document.createElement("a")
      a.href = uri
      a.download = `${symbol}_chart.png`
      a.click()
    } else {
      alert("Plotly API недоступен")
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold">StockVision</h2>
        <div className="flex items-center gap-2">
          <div className="text-xs text-zinc-400">
            API:&nbsp;
            {healthQ.isLoading ? "…" :
              healthQ.data?.status === "ok" ?
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-emerald-300">OK</span> :
                <span className="rounded-full bg-red-500/20 px-2 py-0.5 text-red-300">нет связи</span>}
          </div>
          <ThemeToggle />
        </div>
      </div>
      <SymbolInput onSubmit={setSymbol} initial={symbol} />
      <div className="rounded-2xl border border-border bg-card/60 backdrop-blur p-4 shadow-soft">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            {/* Период */}
            <div className="flex items-center gap-2">
              <span className="text-sm text-zinc-400">Период:</span>
              <select
                className="rounded-xl border border-border bg-zinc-900/60 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-indigo-500"
                value={range}
                onChange={e=>setRange(e.target.value)}
              >
                <option>1m</option><option>3m</option><option>6m</option>
                <option>1y</option><option>2y</option><option>5y</option><option>10y</option>
                <option>ytd</option><option>max</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm text-zinc-400">Интервал:</span>
              <select
                className="rounded-xl border border-border bg-zinc-900/60 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-indigo-500"
                value={interval}
                onChange={e=>setInterval(e.target.value)}
              >
                <option>1d</option><option>1wk</option><option>1mo</option><option>1h</option>
              </select>
            </div>

            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                className="rounded border-border bg-zinc-900 text-indigo-500 focus:ring-indigo-500"
                checked={autoRefresh}
                onChange={e=>setAutoRefresh(e.target.checked)}
              />
              <span className="text-sm">Авто-обновление (5 мин)</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <ModelSelector model={model} setModel={setModel} />
            <ForecastToggles
              show={showForecast} setShow={setShowForecast}
              horizon={horizon} setHorizon={setHorizon}
              conf={conf} setConf={setConf}
            />
          </div>

          {historyQ.isLoading && <Loader text="Загружаем историю..." />}
          {historyQ.isError && (
            <ErrorBanner message={
              "Ошибка истории: " + (historyQ.error?.response?.data?.detail ?? historyQ.error?.message ?? "unknown")
            } />
          )}

          {!historyQ.isLoading && !historyQ.isError && (
            <>
              {forecastQ.isError && (
                <ErrorBanner message={
                  "Ошибка прогноза: " + (forecastQ.error?.response?.data?.detail ?? forecastQ.error?.message ?? "unknown")
                } />
              )}

              <Toolbar history={historyQ.data} forecast={forecastQ.data} onSavePng={onSavePng} />

              <Chart
                history={historyQ.data}
                forecast={forecastQ.data}
                showForecast={showForecast}
                onRefReady={(gd)=>{ plotGdRef.current = gd }}
              />
            </>
          )}
        </div>
      </div>
      <ComparePanel />
    </div>
  )
}