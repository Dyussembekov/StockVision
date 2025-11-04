export default function ModelSelector({ model, setModel }){
  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-zinc-400">Модель:</span>
      <select
        className="rounded-xl border border-border bg-zinc-900/60 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-indigo-500"
        value={model}
        onChange={e=>setModel(e.target.value)}
      >
        <option value="prophet">Prophet</option>
        <option value="arima">ARIMA</option>
        <option value="lstm">LSTM</option>
      </select>
    </div>
  )
}
