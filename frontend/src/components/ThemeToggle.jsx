import { useEffect, useState } from "react"

export default function ThemeToggle(){
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem("theme")
    if(saved) return saved === "dark"
    return true
  })

  useEffect(()=>{
    const root = document.documentElement
    if(dark){
      root.classList.add("dark")
      localStorage.setItem("theme", "dark")
    } else {
      root.classList.remove("dark")
      localStorage.setItem("theme", "light")
    }
  }, [dark])

  return (
    <button
      className="inline-flex items-center gap-2 rounded-xl border border-border bg-card/60 backdrop-blur px-3 py-2 text-sm hover:bg-card"
      onClick={()=>setDark(v=>!v)}
      title="Переключить тему"
    >
      <span className="i">🌓</span>
      <span>{dark ? "Тёмная" : "Светлая"}</span>
    </button>
  )
}
