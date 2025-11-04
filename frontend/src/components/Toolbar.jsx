import { toCSV, downloadText } from "../utils/csv"

export default function Toolbar({ history, forecast, onSavePng }){
  const exportHistory = () => {
    if(!history?.data?.length) return
    const csv = toCSV(history.data, ["date","open","high","low","close","volume"])
    downloadText(`${history.symbol}_history.csv`, csv)
  }

  const exportForecast = () => {
    if(!forecast?.pred?.length) return
    const csv = toCSV(forecast.pred, ["date","yhat","yhat_lower","yhat_upper"])
    downloadText(`${forecast.symbol}_forecast_${forecast.model}.csv`, csv)
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button className="rounded-xl border border-border px-3 py-2 text-sm hover:bg-zinc-900/60" onClick={exportHistory}>
        Экспорт истории CSV
      </button>
      <button className="rounded-xl border border-border px-3 py-2 text-sm hover:bg-zinc-900/60" onClick={exportForecast}>
        Экспорт прогноза CSV
      </button>
      <button className="rounded-xl border border-border px-3 py-2 text-sm hover:bg-zinc-900/60" onClick={onSavePng}>
        Снимок графика PNG
      </button>
    </div>
  )
}
