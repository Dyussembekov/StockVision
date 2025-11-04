import Plot from "react-plotly.js"

export default function Chart({ history, forecast, showForecast, onRefReady }){
  const hist = history?.data ?? []
  const dates = hist.map(d => d.date)
  const closes = hist.map(d => d.close)

  const traces = []
  if(hist.length){
    traces.push({
      x: dates, y: closes, type: "scatter", mode: "lines",
      name: `${history.symbol} Close`
    })
  }

  if(showForecast && forecast?.pred?.length){
    const fx = forecast.pred.map(p => p.date)
    const fy = forecast.pred.map(p => p.yhat)
    const lower = forecast.pred.map(p => p.yhat_lower)
    const upper = forecast.pred.map(p => p.yhat_upper)
    traces.push({ x: fx, y: fy, type: "scatter", mode: "lines", name: `Forecast (${forecast.model})`, line: { dash: "dot" } })
    traces.push({
      x: [...fx, ...fx.slice().reverse()],
      y: [...upper, ...lower.slice().reverse()],
      fill: "toself",
      mode: "lines",
      type: "scatter",
      name: "Доверительный интервал",
      line: { width: 0 },
      opacity: 0.2
    })
  }

  const layout = {
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)",
    margin: { l: 48, r: 12, t: 28, b: 40 },
    xaxis: { gridcolor: "#1f2430" },
    yaxis: { gridcolor: "#1f2430" },
    legend: { orientation: "h" }
  }

  const onInit = (fig, gd) => onRefReady?.(gd)
  const onUpdate = (fig, gd) => onRefReady?.(gd)

  return (
    <div className="rounded-2xl border border-border bg-card/60 p-2 md:p-3 shadow-soft">
      <Plot
        data={traces}
        layout={layout}
        style={{ width: "100%", height: "520px" }}
        useResizeHandler
        onInitialized={onInit}
        onUpdate={onUpdate}
      />
    </div>
  )
}
