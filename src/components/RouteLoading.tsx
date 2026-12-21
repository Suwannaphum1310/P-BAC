const RouteLoading = () => (
  <div
    role="status"
    aria-live="polite"
    className="min-h-screen flex flex-col items-center justify-center gap-3 bg-background text-foreground"
  >
    <div className="h-9 w-9 animate-spin rounded-full border-2 border-muted border-t-[#8b0000] dark:border-t-[#FFD166]" />
    <p className="text-xs font-medium text-muted-foreground">กำลังโหลด...</p>
  </div>
);

export default RouteLoading;
