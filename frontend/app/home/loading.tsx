export default function HomeLoading() {
  return (
    <div data-gg-loading="1" className="min-h-[115vh] bg-[#0c1d4c] text-white">
      <div className="container-x py-20 space-y-6 animate-pulse">
        <div className="h-6 w-48 rounded-full bg-white/15" />
        <div className="h-12 w-3/4 max-w-2xl rounded-2xl bg-white/15" />
        <div className="h-5 w-2/3 max-w-xl rounded-xl bg-white/10" />
        <div className="mt-10 h-20 w-full rounded-2xl bg-white/10" />
      </div>
    </div>
  );
}
