export default function AnimatedBackground() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-slate-50 dark:bg-slate-950">
      {/* Grid pattern overlay */}
      <div
        className="absolute inset-0 opacity-[0.04] dark:opacity-[0.03]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(0,0,0,1) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,1) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      {/* Glowing blobs */}
      <div className="absolute -top-32 -left-32 w-[500px] h-[500px] bg-purple-700/25 rounded-full blur-3xl animate-blob" />
      <div className="absolute top-10 right-0 w-[400px] h-[400px] bg-violet-600/20 rounded-full blur-3xl animate-blob animation-delay-2000" />
      <div className="absolute bottom-0 left-1/4 w-[450px] h-[450px] bg-pink-700/20 rounded-full blur-3xl animate-blob animation-delay-4000" />
      <div className="absolute bottom-20 right-1/3 w-[350px] h-[350px] bg-indigo-600/15 rounded-full blur-3xl animate-blob animation-delay-6000" />
    </div>
  )
}
