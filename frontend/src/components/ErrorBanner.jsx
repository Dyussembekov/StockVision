export default function ErrorBanner({ message }){
  if(!message) return null
  return (
    <div className="rounded-2xl border border-red-900/50 bg-red-900/20 px-4 py-3 text-red-200">
      {message}
    </div>
  )
}
