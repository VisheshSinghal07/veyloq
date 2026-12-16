/** Appears the moment a menu item is pressed, inside the dashboard frame. */
export default function Loading() {
  return (
    <div role="status" className="grid animate-pulse gap-6">
      <span className="sr-only">Loading</span>
      <div className="panel h-10 w-2/5" />
      <div className="panel h-28" />
      <div className="panel h-64" />
    </div>
  );
}
