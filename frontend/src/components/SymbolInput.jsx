import { useState } from "react"

const popular = ["AAPL","TSLA","NVDA","AMZN","MSFT","META"]

export default function SymbolInput({ onSubmit, initial="AAPL" }){
  const [sym, setSym] = useState(initial)
  return (
    <div className="rounded-2xl border border-border bg-card/60 backdrop-blur p-4 shadow-soft">
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <input
            className="w-full rounded-xl border border-border bg-zinc-900/60 px-3 py-2 text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-500 focus:ring-indigo-500"
            value={sym}
            onChange={e => setSym(e.target.value.toUpperCase())}
            placeholder="Введите тикер, напр. AAPL"
            spellCheck={false}
          />
          <button
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500 px-4 py-2 font-semibold text-zinc-900 hover:bg-indigo-400"
            onClick={()=>onSubmit(sym)}
          >
            Загрузить
          </button>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="text-xs text-zinc-400">Популярные:</div>
          {popular.map(p => (
            <button
              key={p}
              className="rounded-xl border border-border px-3 py-1.5 text-sm text-zinc-200 hover:bg-zinc-900/70"
              onClick={()=>{setSym(p); onSubmit(p)}}
            >
              {p}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
