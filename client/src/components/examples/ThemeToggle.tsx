import ThemeToggle from '../ThemeToggle'

export default function ThemeToggleExample() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-4">Theme Toggle</h3>
        <div className="flex items-center gap-4">
          <span className="text-sm text-muted-foreground">Toggle between light and dark mode:</span>
          <ThemeToggle />
        </div>
      </div>
    </div>
  )
}