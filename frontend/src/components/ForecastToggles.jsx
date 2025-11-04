export default function ForecastToggles({ show, setShow, horizon, setHorizon, conf, setConf }){
  return (
    <div className="flex flex-wrap items-center gap-3">
      <label className="inline-flex items-center gap-2">
        <input
          type="checkbox"
          className="rounded border-border bg-zinc-900 text-indigo-500 focus:ring-indigo-500"
          checked={show}
          onChange={e=>setShow(e.target.checked)}
        />
        <span className="text-sm">Показывать прогноз</span>
      </label>

      <div className="flex items-center gap-2">
        <span className="text-sm text-zinc-400">Горизонт:</span>
        <input
          className="w-24 rounded-xl border border-border bg-zinc-900/60 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-indigo-500"
          type="number" min="1" max="365" value={horizon}
          onChange={e=>setHorizon(Number(e.target.value))}
        />
        <span className="text-sm text-zinc-400">дней</span>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-sm text-zinc-400">Доверие:</span>
        <input
          className="w-24 rounded-xl border border-border bg-zinc-900/60 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-indigo-500"
          type="number" step="0.05" min="0.5" max="0.99" value={conf}
          onChange={e=>setConf(Number(e.target.value))}
        />
      </div>
    </div>
  )
}
